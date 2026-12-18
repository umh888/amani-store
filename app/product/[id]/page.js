import { PRODUCTS } from '../../../lib/seed';
import ProductClient from './ProductClient';

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ id: p.id }));
}

export default function ProductPage({ params }) {
  return <ProductClient productId={params.id} />;
}
