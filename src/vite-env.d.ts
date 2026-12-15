/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />
declare module "katex/contrib/mhchem";
declare module "*.md?raw" {
  const content: string;
  export default content;
}
