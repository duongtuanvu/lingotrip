import "./style.css";
import { mountCharacterStudio } from "./character-studio/character-studio.ts";

const host = document.querySelector<HTMLElement>("#studio");
if (host) mountCharacterStudio(host);
