import type { CardProduct } from "@/lib/products";
export const PRODUCT_BUCKET = "produtos";
export const MAX_IMAGES = 10;

export type ProductAttributes = {
  decoracaoSazonal: boolean;
  paisOrigem: string;
  personalizado: boolean;
  quantidadePacote: number;
  material: string;
  estilo: string;
  semFio: boolean; // contém Bluetooth, Wi-Fi e/ou radiofrequência
  quantidadeEmbalagem: number;
  envioDe: string;
};

export const DEFAULT_ATTRIBUTES: ProductAttributes = {
  decoracaoSazonal: false,
  paisOrigem: "Brasil",
  personalizado: false,
  material: "",
  estilo: "",
  semFio: false,
  quantidadePacote: 1,
  quantidadeEmbalagem: 1,
  envioDe: "Ceará",
};

// tudo que o popup de edição precisa para preencher o formulário
export type ProductDetail = {
  id: number;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  active: boolean;
  categoryName: string;
  stock: number;
  attributes: ProductAttributes;
  media: { id: number; url: string; position: number }[];
  tags: string[];
};

// item da lista da página de gestão
export type AdminListItem = CardProduct & {
  active: boolean;
  stock: number;
  tags: string[];
};