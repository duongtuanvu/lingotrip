import {defineConfig} from 'vite';
const proxy = {'/api': 'http://127.0.0.1:8787'};
export default defineConfig({root:'apps/web',server:{port:4173,strictPort:true,proxy},preview:{port:4173,strictPort:true,proxy},build:{outDir:'../../dist',emptyOutDir:true}});
