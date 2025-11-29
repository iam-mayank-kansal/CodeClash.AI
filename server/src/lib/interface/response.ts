export interface ResponsePayload<T> {
  message: string;
  data: T | null;
  error?: string | any;
}
