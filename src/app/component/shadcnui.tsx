"use client";

import React from "react";

const sections: Array<{ title: string; body: string }> = [
  {
    title: "Setup",
    body: `1. Create project\n   npx create-next-app@latest my-app --typescript --tailwind --app\n\n2. Init shadcn/ui\n   npx shadcn-ui@latest init\n\n3. Add components\n   npx shadcn-ui@latest add button card input label dialog form table toast avatar badge`,
  },
  {
    title: "Button",
    body: `<Button>Default</Button>\n<Button variant=\"secondary\">Secondary</Button>\n<Button variant=\"destructive\">Delete</Button>\n<Button size=\"icon\">...</Button>`,
  },
  {
    title: "Input + Label",
    body: `<div className=\"grid gap-1.5\">\n  <Label htmlFor=\"email\">Email</Label>\n  <Input id=\"email\" type=\"email\" placeholder=\"you@example.com\" />\n</div>`,
  },
  {
    title: "Card",
    body: `<Card>\n  <CardHeader>\n    <CardTitle>Card Title</CardTitle>\n    <CardDescription>Description</CardDescription>\n  </CardHeader>\n  <CardContent>Content</CardContent>\n</Card>`,
  },
  {
    title: "Dialog",
    body: `<Dialog>\n  <DialogTrigger asChild>\n    <Button variant=\"outline\">Open</Button>\n  </DialogTrigger>\n  <DialogContent>...</DialogContent>\n</Dialog>`,
  },
  {
    title: "Notes",
    body: `- Keep JSX inside a component return.\n- Do not paste standalone JSX blocks at file root in .tsx.\n- If a component import fails, run shadcn add for that component.`,
  },
];

export default function Shadcnui() {
  return (
    <main className="mx-auto max-w-4xl p-6 sm:p-8">
      <h1 className="mb-2 text-2xl font-bold">ShadCN UI Readable Reference</h1>
      <p className="mb-6 text-sm text-gray-600">
        Clean, readable guide version of your notes.
      </p>

      <div className="space-y-4">
        {sections.map((section) => (
          <section key={section.title} className="rounded-lg border bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-lg font-semibold">{section.title}</h2>
            <pre className="overflow-x-auto rounded-md bg-gray-50 p-3 text-sm leading-6 whitespace-pre-wrap">
              {section.body}
            </pre>
          </section>
        ))}
      </div>
    </main>
  );
}
