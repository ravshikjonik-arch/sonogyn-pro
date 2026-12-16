"use client";

import { Share2 } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { buildPageShareLinks, pageShareAllowed, shareUrlForPage } from "@/lib/share/page-share";

function currentShare() {
  if (typeof window === "undefined") return null;
  const url = shareUrlForPage(window.location.href);
  if (!url) return null;
  return buildPageShareLinks({ title: document.title, url });
}

export function SharePageButton() {
  const pathname = usePathname() || "/";
  const [nativeShare, setNativeShare] = useState(false);

  useEffect(() => {
    setNativeShare(typeof navigator.share === "function");
  }, []);

  if (!pageShareAllowed(pathname)) return null;

  async function onNative() {
    const links = currentShare();
    if (!links || typeof navigator.share !== "function") return;
    try {
      await navigator.share({ title: links.title, text: links.text, url: links.url });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Меню телефона не открылось. Скопируйте ссылку.");
    }
  }

  async function onCopy() {
    const links = currentShare();
    if (!links) return;
    try {
      await navigator.clipboard.writeText(links.url);
      toast.success("Ссылка скопирована");
    } catch {
      toast.error("Не удалось скопировать ссылку");
    }
  }

  function onMail() {
    const links = currentShare();
    if (!links) return;
    window.location.href = links.mailto;
  }

  function onTelegram() {
    const links = currentShare();
    if (!links) return;
    window.open(links.telegram, "_blank", "noopener,noreferrer");
  }

  function onWhatsapp() {
    const links = currentShare();
    if (!links) return;
    window.open(links.whatsapp, "_blank", "noopener,noreferrer");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="shrink-0 gap-1.5 px-2"
          aria-label="Поделиться этой страницей"
          data-testid="share-page-button"
        >
          <Share2 className="h-4 w-4" />
          <span className="hidden sm:inline">Поделиться</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <p className="px-2 py-1.5 text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">
          Уходит только ссылка на эту страницу. Текст закона или рекомендации не прикладывается.
        </p>
        <DropdownMenuSeparator />
        {nativeShare ? (
          <DropdownMenuItem onSelect={() => void onNative()}>Меню телефона</DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onSelect={() => void onCopy()}>Скопировать ссылку</DropdownMenuItem>
        <DropdownMenuItem onSelect={onMail}>На почту</DropdownMenuItem>
        <DropdownMenuItem onSelect={onTelegram}>В Telegram</DropdownMenuItem>
        <DropdownMenuItem onSelect={onWhatsapp}>В WhatsApp</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
