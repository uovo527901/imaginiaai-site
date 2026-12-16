export const sampleCardsEndpoint = "/.netlify/functions/home-sample-cards";
export const sampleCardPhotoTypes = ["image/jpeg", "image/png", "image/webp"];
export const sampleCardPhotoLimit = 2_000_000;
export const sampleCardTitleLimit = 80;

export const sampleCardStudios = {
  seedance: { title: "Seedance 2.5", image: "/hero-media/robot-battle.webp", videoUrl: "/hero-media/robot-battle.mp4", href: "/seedance/" },
  kling: { title: "Kling Studio", image: "/academy/media/city.webp", href: "/kling/" },
  happywan: { title: "HappyWan Prime", image: "/academy/media/room.webp", href: "#happywan-prime" },
  nanobanana: { title: "Nano Banana 3", image: "/academy/media/portrait.webp", href: "#nano-banana-3" },
};

export const defaultSampleCards = Object.entries(sampleCardStudios).map(([id, { title }]) => ({ id, title }));
