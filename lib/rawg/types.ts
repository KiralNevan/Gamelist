export type RawgGenre = {
  id: number;
  name: string;
  slug: string;
};

export type RawgPlatformRef = {
  platform: {
    id: number;
    name: string;
    slug: string;
  } | null;
};

export type RawgScreenshot = {
  id: number;
  image: string;
};

export type RawgGame = {
  id: number;
  slug: string;
  name: string;
  released: string | null;
  background_image: string | null;
  background_image_additional?: string | null;
  rating: number;
  ratings_count: number;
  metacritic: number | null;
  added: number;
  genres: RawgGenre[];
  platforms: RawgPlatformRef[] | null;
  short_screenshots?: RawgScreenshot[];
};

export type RawgGameDetail = RawgGame & {
  description_raw?: string | null;
  description?: string | null;
  screenshots?: RawgScreenshot[];
};

export type RawgGamesResponse = {
  count: number;
  next: string | null;
  previous: string | null;
  results: RawgGame[];
};

export type MappedGameGenre = {
  rawgId: number;
  name: string;
  slug: string;
};

export type MappedGamePlatform = {
  rawgId: number;
  name: string;
  slug: string;
};

export type MappedGame = {
  rawgId: number;
  slug: string;
  name: string;
  description: string | null;
  coverUrl: string | null;
  backgroundUrl: string | null;
  screenshots: string[];
  releasedAt: Date | null;
  metacritic: number | null;
  rawgRating: number | null;
  rawgRatingsCount: number;
  rawgAdded: number;
  genres: MappedGameGenre[];
  platforms: MappedGamePlatform[];
};
