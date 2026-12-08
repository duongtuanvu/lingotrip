import {defineConfig} from 'vite';
export default defineConfig({root:'apps/web',server:{port:4173,strictPort:true},preview:{port:4173,strictPort:true},build:{outDir:'../../dist',emptyOutDir:true}});
