import { useRef } from "react";
import { Copy, Download, Instagram, Mail, MessageCircle } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";

import { Button } from "@/components/ui/button";

type ShareActionsProps = {
  url: string;
  title: string;
  onNotice: (message: string) => void;
};

export function ShareActions({ url, title, onNotice }: ShareActionsProps) {
  const qrRef = useRef<HTMLCanvasElement>(null);
  const text = `${title} — your wedding album is ready: ${url}`;

  const copy = async (message: string) => {
    try {
      await navigator.clipboard.writeText(url);
      onNotice(message);
    } catch {
      onNotice("Couldn’t copy automatically. Select the link and copy it.");
    }
  };

  const downloadQr = () => {
    const canvas = qrRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${title || "album"}-qr.png`.replace(/\s+/g, "-").toLocaleLowerCase();
    link.click();
    onNotice("QR code downloaded.");
  };

  const action = "h-11 justify-start gap-2 rounded-md border-border bg-panel px-3 text-sm";

  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="grid grid-cols-2 content-start gap-2">
        <Button type="button" variant="outline" className={action} onClick={() => copy("Link copied.")}>
          <Copy aria-hidden="true" className="size-4" /> Copy link
        </Button>
        <Button type="button" variant="outline" className={action} asChild>
          <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
            <MessageCircle aria-hidden="true" className="size-4" /> WhatsApp
          </a>
        </Button>
        <Button
          type="button"
          variant="outline"
          className={action}
          onClick={() => copy("Link copied. Paste it into your Instagram story or bio.")}
        >
          <Instagram aria-hidden="true" className="size-4" /> Instagram
        </Button>
        <Button type="button" variant="outline" className={action} asChild>
          <a href={`mailto:?subject=${encodeURIComponent(`${title} — your album`)}&body=${encodeURIComponent(text)}`}>
            <Mail aria-hidden="true" className="size-4" /> Email
          </a>
        </Button>
      </div>
      <div className="flex items-center gap-3 rounded-lg border border-border bg-panel p-2 sm:flex-col sm:gap-2">
        <QRCodeCanvas ref={qrRef} value={url} size={112} marginSize={2} aria-label="QR code for the album link" />
        <Button type="button" variant="ghost" className="h-9 gap-2 px-3 text-xs" onClick={downloadQr}>
          <Download aria-hidden="true" className="size-3.5" /> Download QR
        </Button>
      </div>
    </div>
  );
}
