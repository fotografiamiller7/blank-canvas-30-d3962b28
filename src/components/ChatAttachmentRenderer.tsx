import { Download, FileText, Image as ImageIcon, Film, Music } from "lucide-react";

interface Props {
  url: string;
  type: string;
  name: string;
}

const ChatAttachmentRenderer = ({ url, type, name }: Props) => {
  if (type.startsWith("image/")) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="block mt-1">
        <img
          src={url}
          alt={name}
          className="max-w-[250px] max-h-[200px] rounded-md object-cover border border-border/30 cursor-pointer hover:opacity-90 transition-opacity"
          loading="lazy"
        />
      </a>
    );
  }

  if (type.startsWith("audio/")) {
    return (
      <div className="mt-1">
        <audio controls preload="metadata" className="max-w-[250px]">
          <source src={url} type={type} />
        </audio>
      </div>
    );
  }

  if (type.startsWith("video/")) {
    return (
      <div className="mt-1">
        <video controls preload="metadata" className="max-w-[250px] max-h-[200px] rounded-md">
          <source src={url} type={type} />
        </video>
      </div>
    );
  }

  // Generic file
  const icon = type.includes("pdf") ? <FileText className="w-4 h-4" /> : <Download className="w-4 h-4" />;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2 mt-1 px-2 py-1.5 rounded-md bg-background/20 hover:bg-background/30 transition-colors text-xs"
    >
      {icon}
      <span className="truncate max-w-[180px]">{name}</span>
      <Download className="w-3 h-3 opacity-50 shrink-0" />
    </a>
  );
};

export default ChatAttachmentRenderer;
