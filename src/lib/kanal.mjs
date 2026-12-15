// Hvornår et kort må vise YouTube-logo og kanalnavn (16/12-2026, Jacobs ja).
// Nye og omskrevne artikler (recipe: 3) bygger på webkilder; videoen er kun et tillæg midt i artiklen.
// Deres kort må derfor ikke se ud, som om videoen er kilden. Ældre artikler er skrevet ud fra en video,
// så dér er kanalnavnet en ærlig kreditering. Når robotten omskriver en gammel artikel, får den
// recipe: 3, og logoet forsvinder af sig selv ved næste byg. Kanalnavnet bliver stående i artiklen
// (videoafsnittet krediterer stadig skaberen).
export const visKanal = (fm) => (fm && fm.recipe !== 3 && fm.channelTitle) || null;
