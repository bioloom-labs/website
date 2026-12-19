import { useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import Home from "./pages/Home.jsx";
import About from "./pages/About.jsx";
import Research from "./pages/Research.jsx";
import People from "./pages/People.jsx";
import Publications from "./pages/Publications.jsx";
import News from "./pages/News.jsx";
import Contact from "./pages/Contact.jsx";
import { dataSettled, fetchJSONC } from "./utils/jsonc.js";

export default function App() {
  const location = useLocation();

  // On every route change, force the top of the page into view. Without this
  // the window keeps its previous scroll position, so returning to an
  // already-visited page lands mid-page instead of at the top. documentElement
  // is the scroll/snap container for the About and Home pages, and that is what
  // window.scrollTo drives, so this covers the snap pages too.
  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }, [location.pathname]);

  // Preload About page background videos early so they are cached
  // by the time the user scrolls through the scenes.
  useEffect(() => {
    let cancelled = false;

    function injectPreloadLinks(videos) {
      if (!videos || typeof document === "undefined") return;

      const urls = new Set();
      if (videos.intro) urls.add(videos.intro);
      if (videos.sections) urls.add(videos.sections);
      if (Array.isArray(videos.narrative)) {
        videos.narrative.forEach((u) => {
          if (u) urls.add(u);
        });
      }

      urls.forEach((href) => {
        if (!href) return;
        if (document.querySelector(`link[data-preload-video="${href}"]`)) {
          return;
        }
        const link = document.createElement("link");
        link.rel = "preload";
        link.as = "video";
        link.href = href;
        link.crossOrigin = "anonymous";
        link.dataset.preloadVideo = href;
        document.head.appendChild(link);
      });
    }

    async function preloadAboutVideos() {
      // Warm the About page so its first videos are cached before the user
      // navigates. Shared clips are de-duplicated via the data-preload-video
      // attribute.
      for (const path of ["/data/about.jsonc"]) {
        try {
          const data = await fetchJSONC(path);
          if (cancelled) return;
          injectPreloadLinks(data?.videos);
        } catch {
          // Fail silently; pages still load videos on demand.
        }
      }
    }

    preloadAboutVideos();

    return () => {
      cancelled = true;
    };
  }, []);

  // Lift the loading screen from index.html once the page's data is in and has
  // had two frames to render. This runs after the page's own effects, so its
  // fetches have already started.
  useEffect(() => {
    const loader = document.getElementById("site-loader");
    if (!loader) return;
    dataSettled().then(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          loader.classList.add("gone");
          setTimeout(() => loader.remove(), 400);
        });
      });
    });
  }, []);

  return (
    <div className={[
      "bg-[radial-gradient(1200px_600px_at_80%_-10%,rgba(16,185,129,0.2),transparent),radial-gradient(800px_400px_at_10%_20%,rgba(4,120,87,0.15),transparent)] bg-brand-950 text-white",
      "min-h-screen",
    ].join(" ")}>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/research" element={<Research />} />
        <Route path="/people" element={<People />} />
        {/* Each member also has a URL of their own, which opens their bio. */}
        <Route path="/people/:slug" element={<People />} />
        <Route path="/publications" element={<Publications />} />
        <Route path="/news" element={<News />} />
        {/* A blog post has a URL of its own, which opens it. */}
        <Route path="/news/:id" element={<News />} />
        <Route path="/contact" element={<Contact />} />
      </Routes>
      {location.pathname === "/" || location.pathname === "/about" ? null : <Footer />}
    </div>
  );
}
