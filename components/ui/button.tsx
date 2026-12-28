// shadcn/ui New York button, adapted for the LoopDeposit theme (MIT).
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
const variants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-base font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:size-5",
  {
    variants: {
      variant: {
        default: "bg-[#101815] text-white hover:bg-[#006844]",
        light: "bg-[#006844] text-white hover:bg-[#054733]",
        outline: "border border-[#b8c9bf] text-[#103d30] hover:bg-[#ebf4eb]",
        danger: "text-[#a63420] border border-[#dcc0bc] hover:bg-[#fff3ec]",
      },
    },
    defaultVariants: { variant: "default" },
  },
);
export function Button({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof variants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(variants({ variant }), className)}
      {...props}
    />
  );
}
