/**
 * Barrel for all Mongoose models (CLAUDE.md §5). Importing from "@backend/models"
 * also guarantees every schema is registered before population/queries run.
 *
 * Note: auth session storage is managed by the Auth.js MongoDB adapter
 * (introduced in Phase 1) — see DECISIONS.md.
 */
export * from "./common";
export * from "./seoAeoGeo";
export * from "./registry";

export * from "./User";
export * from "./Product";
export * from "./Collection";
export * from "./Concern";
export * from "./Ingredient";
export * from "./Review";
export * from "./QAThread";
export * from "./Cart";
export * from "./Order";
export * from "./Payment";
export * from "./ShippingMethod";
export * from "./TaxRule";
export * from "./Coupon";
export * from "./CouponRedemption";
export * from "./Wishlist";
export * from "./LoyaltyAccount";
export * from "./LoyaltyTransaction";
export * from "./BlogPost";
export * from "./Faq";
export * from "./PolicyPage";
export * from "./HomepageSection";
export * from "./Announcement";
export * from "./NewsletterSubscriber";
export * from "./ContactSubmission";
export * from "./SupportTicket";
export * from "./AuditLog";
export * from "./Counter";
export * from "./Settings";
export * from "./Redirect";
export * from "./SystemPageSeo";
export * from "./EmailCampaign";
export * from "./GiftCard";
export * from "./PushNotification";
export * from "./Category";
export * from "./ReturnRequest";
export * from "./AdminSession";
export * from "./LoginHistory";
export * from "./Segment";
export * from "./PushSubscription";


