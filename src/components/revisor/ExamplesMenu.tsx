"use client";

import { Library } from "lucide-react";
import { ActionMenu } from "@/components/ui/ActionMenu";

export type ExampleItem = { id: string; name: string };

/** Menú con los contratos de ejemplo del Revisor. */
export function ExamplesMenu({ items, onSelect }: { items: ExampleItem[]; onSelect: (id: string) => void }) {
  return (
    <ActionMenu
      label="Cargar un contrato de ejemplo"
      menuLabel="Contratos de ejemplo"
      icon={<Library />}
      text="Ejemplos"
      items={items}
      onSelect={onSelect}
      align="start"
    />
  );
}
