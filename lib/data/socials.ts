import type { FooterIconName } from "@/components/icons/FooterIcons";

export type SocialLink = { label: string; url: string; icon: FooterIconName };

export const contactLinks: SocialLink[] = [
  { label: "christianlugod05@gmail.com", url: "mailto:christianlugod05@gmail.com", icon: "EmailIcon" },
  { label: "0928 666 5903", url: "tel:+639286665903", icon: "PhoneIcon" },
];

export const socialLinks: SocialLink[] = [
  { label: "GitHub", url: "https://github.com/topzdev", icon: "GithubIcon" },
  { label: "LinkedIn", url: "https://www.linkedin.com/in/christianlugod15/", icon: "LinkedInIcon" },
  { label: "Instagram", url: "https://www.instagram.com/_christopz", icon: "InstagramIcon" },
  { label: "Facebook", url: "https://www.facebook.com/Christoplugod", icon: "FacebookIcon" },
];

export const contactSection = {
  title: "Got a project? Let’s talk.",
  subtitle:
    "Tell me what you want to build or fix. I’m also open to new opportunities.",
  /** Must match the form name in public/__forms.html */
  formName: "contact",
  successMessage: "Message sent. I’ll reply to the email address you gave.",
  errorMessage: "Your message didn’t send. Try again, or email me at",
  // Netlify rejects form requests over 8 MB; the rest is left for the text fields.
  fileMaxBytes: 7 * 1024 * 1024,
  fileHint: "PDF, image or document, up to 7 MB.",
};

export type Testimonial = {
  name: string;
  position: string;
  quote: string;
  imagePath: string;
};

export const testimonials: Testimonial[] = [
  {
    name: "Miko Suarez",
    position: "COO, WebDev200",
    quote:
      "Christian is not only great for design and development, he is a problem solver who always delivers an exceptional quality of work. Highly recommended",
    imagePath: "/profiles/miko_suarez_vgxzkv",
  },
  {
    name: "Aldrin Plata",
    position: "OM, WebDev200",
    quote:
      "I've worked with Christian on several projects and am always impressed by his dedication and problem-solving skills. He's a true professional and creative asset.",
    imagePath: "/profiles/aldrin-plata_dcnt7m",
  },
  {
    name: "Sebastian Lavarias",
    position: "Senior full-stack developer",
    quote:
      "Christian is a great collaborator and a pleasure to work with. We’ve worked on projects together, and he consistently brings energy, ideas, and support. I highly recommend him.",
    imagePath: "/profiles/basti_laravarias_vj96kd",
  },
];
