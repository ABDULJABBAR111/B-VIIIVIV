import Checkout from '@/components/Checkout';

export default async function CheckoutPage({ params }: { params: Promise<{ holdId: string }> }) {
  const { holdId } = await params;
  return <Checkout holdId={holdId} />;
}
