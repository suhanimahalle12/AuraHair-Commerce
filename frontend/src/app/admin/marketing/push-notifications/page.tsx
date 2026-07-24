/** Marketing → Push Notifications. Not yet a real module — no push subscription/delivery infra exists. */
export default function PushNotificationsAdminPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-500 text-oj-forest">Push notifications</h1>
      <p className="max-w-xl font-body text-sm font-300 text-oj-ink/70">
        Web/app push isn&apos;t built yet — there&apos;s no subscription capture or delivery
        infrastructure in the store today. This page is a placeholder for that future module.
      </p>
    </div>
  );
}
