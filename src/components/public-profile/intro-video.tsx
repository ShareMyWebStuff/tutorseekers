"use client";

import { Video } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export function IntroVideo({ url, name }: { url: string; name: string }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setIsOpen(true)}>
        <Video aria-hidden="true" />
        Watch introduction
      </Button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-3xl">
          <DialogTitle>{name}&apos;s introduction video</DialogTitle>
          <video
            src={url}
            controls
            playsInline
            className="max-h-[70vh] w-full rounded-xl bg-black"
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
