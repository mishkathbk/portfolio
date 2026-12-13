import Hero from "@/components/Hero";
import Nav from "@/components/Nav";
import { Contact, Journey, Numbers, Statement, Toolbox, Work } from "@/components/Story";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Statement />
        <Journey />
        <Work />
        <Numbers />
        <Toolbox />
        <Contact />
      </main>
    </>
  );
}
