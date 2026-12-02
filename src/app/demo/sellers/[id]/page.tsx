import { SellerProfileView } from '@/components/workspace/SellerProfileView';

export default async function DemoSellerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <SellerProfileView sellerId={decodeURIComponent(id)} />;
}
