export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://rcvitc.in";
export const EMAIL = "contact@rcvitc.in";
export const INSTAGRAM = "https://www.instagram.com/robotics_club_vitc/";
export const LINKEDIN = "https://in.linkedin.com/company/robotics-club-vitc";
export const MAPS = "https://maps.google.com/?q=VIT+Chennai";

/** Link to a page on the main club site. */
export const site = (path: string) => `${SITE_URL}${path}`;
