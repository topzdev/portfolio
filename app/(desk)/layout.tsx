import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Hold } from "@/components/layout/Hold";
import styles from "@/components/draft/draft.module.css";

export default function DeskLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.page}>
      <Header />
      <Hold>
      <main id="main-content">{children}</main>
      <Footer />
      </Hold>
    </div>
  );
}
