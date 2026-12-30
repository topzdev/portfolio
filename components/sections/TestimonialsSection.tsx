import Image from "next/image";
import { cloudinaryUrl } from "@/lib/data/profile";
import { testimonials, type Testimonial } from "@/lib/data/socials";
import { cn } from "@/lib/utils";

function Quote({ item, large = false }: { item: Testimonial; large?: boolean }) {
  return (
    <figure>
      <blockquote className={cn(large ? "text-[clamp(1.5rem,1.2rem+1.6vw,2.5rem)] font-bold leading-[1.25] tracking-tight" : "text-lg")}>
        “{item.quote.replace(/\.$/, "")}.”
      </blockquote>
      <figcaption className="mt-6 flex items-center gap-4">
        <Image src={cloudinaryUrl(item.imagePath, 160)} alt="" width={52} height={52} unoptimized className="h-13 w-13 rounded-full object-cover" />
        <span>
          <span className="block font-semibold">{item.name}</span>
          <span className="block text-ink-muted">{item.position}</span>
        </span>
      </figcaption>
    </figure>
  );
}

export function TestimonialsSection() {
  const [first, ...rest] = testimonials;
  return (
    <section id="testimonials" className="section bg-sky">
      <div className="wrap">
        <h2 className="sr-only">What colleagues say</h2>
        <div className="reveal">
          <Quote item={first} large />
        </div>
        <div className="reveal mt-14 grid gap-12 md:grid-cols-2 md:gap-16">
          {rest.map((item) => <Quote key={item.name} item={item} />)}
        </div>
      </div>
    </section>
  );
}
