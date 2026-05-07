import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { Organization } from '../entities/organization.entity';

@Injectable()
export class BillingService {
  private stripe: Stripe | null = null;
  private readonly logger = new Logger(BillingService.name);

  constructor(
    @InjectRepository(Organization) private readonly orgRepo: Repository<Organization>,
    private readonly config: ConfigService,
  ) {
    const key = config.get<string>('STRIPE_SECRET_KEY');
    if (key && key !== 'sk_test_REPLACE') {
      this.stripe = new Stripe(key, { apiVersion: '2025-04-30.basil' });
    } else {
      this.logger.warn('Stripe not configured — billing endpoints will return mock data');
    }
  }

  async createCheckoutSession(orgId: string, userEmail: string, priceId: string) {
    if (!this.stripe) return { url: null, message: 'Stripe not configured. Add STRIPE_SECRET_KEY to enable billing.' };

    const org = await this.orgRepo.findOneOrFail({ where: { id: orgId } });
    if (!org.stripeCustomerId) {
      const customer = await this.stripe.customers.create({ email: userEmail, name: org.name, metadata: { orgId } });
      org.stripeCustomerId = customer.id;
      await this.orgRepo.save(org);
    }

    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: org.stripeCustomerId,
      line_items: [{ price: priceId, quantity: 1 }],
      metadata: { organizationId: orgId },
      success_url: `${this.config.get('NEXTJS_URL')}/dashboard?upgraded=true`,
      cancel_url: `${this.config.get('NEXTJS_URL')}/billing`,
    });
    return { url: session.url };
  }

  async createPortalSession(orgId: string) {
    if (!this.stripe) return { url: null, message: 'Stripe not configured.' };
    const org = await this.orgRepo.findOneOrFail({ where: { id: orgId } });
    if (!org.stripeCustomerId) return { url: null, message: 'No billing account yet.' };
    const session = await this.stripe.billingPortal.sessions.create({
      customer: org.stripeCustomerId,
      return_url: `${this.config.get('NEXTJS_URL')}/billing`,
    });
    return { url: session.url };
  }

  async handleWebhook(rawBody: Buffer, signature: string) {
    if (!this.stripe) return;
    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(rawBody, signature, this.config.get('STRIPE_WEBHOOK_SECRET') as string);
    } catch { return; }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const orgId = session.metadata?.organizationId;
      if (orgId) await this.orgRepo.update(orgId, { stripeSubscriptionId: session.subscription as string, subscriptionStatus: 'active' });
    }
    if (event.type === 'customer.subscription.deleted') {
      const sub = event.data.object as Stripe.Subscription;
      const org = await this.orgRepo.findOne({ where: { stripeSubscriptionId: sub.id } });
      if (org) await this.orgRepo.update(org.id, { plan: 'free', subscriptionStatus: 'cancelled' });
    }
  }
}
