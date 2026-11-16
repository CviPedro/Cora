import Link from "next/link";

const tiles = [
  {
    key: "main",
    title: "Destaque principal",
    subtitle: "Espaço reservado para arte",
    href: "/catalogo/mais-vendidos",
    bg: "bg-vinho",
    fg: "text-linho",
    shape: "aspect-[3/4] md:col-span-2 md:row-span-2 md:aspect-auto",
    image: undefined as string | undefined,
  },
  {
    key: "top",
    title: "Destaque 2",
    subtitle: "Espaço reservado para arte",
    href: "/catalogo/natalino",
    bg: "bg-nuvem",
    fg: "text-linho",
    shape: "aspect-[2/1] md:col-span-3 md:aspect-auto",
    image: undefined as string | undefined,
  },
  {
    key: "bottom",
    title: "Destaque 3",
    subtitle: "Espaço reservado para arte",
    href: "/catalogo/mais-vendidos",
    bg: "bg-acafrao",
    fg: "text-cacau",
    shape: "aspect-[2/1] md:col-span-3 md:aspect-auto",
    image: undefined as string | undefined,
  },
];

export default function Highlights() {
  return (
    <section aria-labelledby="destaques" className="mx-auto max-w-6xl px-3 py-6">
      <h2 id="destaques" className="mb-3 text-xl font-bold text-vinho md:text-2xl">
        Destaques
      </h2>

      <div className="grid gap-3 md:aspect-[16/9] md:grid-cols-5 md:grid-rows-2">
        {tiles.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            className={`group relative flex flex-col justify-end overflow-hidden rounded-2xl p-5 ${t.fg} ${t.shape}`}
          >
            {/* camada que dá zoom: cor de fundo + imagem */}
            <div
              aria-hidden
              className={`absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${t.bg}`}
            >
              {t.image && <img src={t.image} alt="" className="h-full w-full object-cover" />}
            </div>

            <div className="relative">
              <h3 className="text-xl font-bold md:text-2xl">{t.title}</h3>
              <p className="text-sm">{t.subtitle}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}