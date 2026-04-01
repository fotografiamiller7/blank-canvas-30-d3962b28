import { useState } from "react";
import { Play } from "lucide-react";
import videoCover2 from "@/assets/video-cover-2.png";

const VideoShowcase = () => {
  return (
    <section className="py-16 sm:py-20 bg-secondary/30">
      <div className="max-w-4xl mx-auto px-4 sm:px-0">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-1.5 text-sm font-medium mb-4">
            <Play className="w-4 h-4" />
            Veja na prática
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold font-heading text-foreground mb-3">
            Como instalar a extensão
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Assista ao tutorial e veja como é simples instalar o Nexus Pro.
          </p>
        </div>

        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-border bg-secondary/50">
            <h3 className="text-sm font-semibold text-foreground">📖 Como instalar a extensão</h3>
          </div>
          <div className="overflow-hidden" style={{ aspectRatio: '21/9' }}>
            <iframe
              className="w-full h-full block"
              src="https://reidoliso5.publit.io/file/TUTORIAL-4K.html?player=default"
              title="Como instalar a extensão"
              allow="autoplay; fullscreen"
              allowFullScreen
              frameBorder="0" />
            
          </div>
        </div>
      </div>
    </section>);

};

export default VideoShowcase;