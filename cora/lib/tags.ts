export type SubTag = { label: string; slug: string };

export type TagItem = {
  label: string;
  slug: string;
  subs: SubTag[];
};

// Edite aqui para mudar as tags e as subcategorias que aparecem no hover.
export const tags: TagItem[] = [
  {
    label: "Natalino",
    slug: "natalino",
    subs: [
      { label: "Enfeites para árvore", slug: "enfeites-arvore" },
      { label: "Religiosos", slug: "religiosos" },
      { label: "Presépios", slug: "presepios" },
      { label: "Guirlandas", slug: "guirlandas" },
      { label: "Mesa de Natal", slug: "mesa-de-natal" },
    ],
  },
  {
    label: "Escritório",
    slug: "escritorio",
    subs: [
      { label: "Organizadores", slug: "organizadores" },
      { label: "Suportes", slug: "suportes" },
      { label: "Porta-canetas", slug: "porta-canetas" },
      { label: "Mesa e setup", slug: "mesa-e-setup" },
    ],
  },
  {
    label: "Cozinha",
    slug: "cozinha",
    subs: [
      { label: "Utensílios", slug: "utensilios" },
      { label: "Porta-temperos", slug: "porta-temperos" },
      { label: "Organização de armário", slug: "organizacao-de-armario" },
      { label: "Cortadores de biscoito", slug: "cortadores-de-biscoito" },
    ],
  },
  {
    label: "Decoração",
    slug: "decoracao",
    subs: [
      { label: "Vasos", slug: "vasos" },
      { label: "Luminárias", slug: "luminarias" },
      { label: "Esculturas", slug: "esculturas" },
      { label: "Porta-retratos", slug: "porta-retratos" },
    ],
  },
  {
    label: "Presentes",
    slug: "presentes",
    subs: [
      { label: "Chaveiros", slug: "chaveiros" },
      { label: "Personalizados", slug: "personalizados" },
      { label: "Miniaturas", slug: "miniaturas" },
      { label: "Para crianças", slug: "para-criancas" },
    ],
  },
];