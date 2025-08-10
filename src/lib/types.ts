export interface Place {
  id: string;
  name: string;
  address: string;
  rating?: number;
  isOpen?: boolean;
  location: {
    lat: number;
    lng: number;
  };
  photoReference?: string;
}

export type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string | Place[];
  createdAt: Date;
  location?: boolean;
  isError?: boolean;
  isRateLimit?: boolean;
  loading?: boolean;
};
