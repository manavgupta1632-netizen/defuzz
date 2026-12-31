import { LibraryBig } from "lucide-react";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/eb-garamond/latin-500.css";
import "@fontsource/eb-garamond/latin-500-italic.css";
import "./globals.css";

export const metadata = {title:"Defuzz — BriefReady", description:"Turn a client message into an editable project brief."};

export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>
    <header><a className="brand" href={(process.env.NEXT_PUBLIC_BASE_PATH || "") + "/"}><i aria-hidden="true"/>defuzz</a>
      <a className="action" href={(process.env.NEXT_PUBLIC_BASE_PATH || "") + "/app/"}><LibraryBig size={18}/> My briefs</a>
    </header>
    <main>{children}</main>
    <footer><span>Defuzz &nbsp; / &nbsp; A BriefReady project</span><span>Team Blacknets</span></footer>
  </body></html>;
}
