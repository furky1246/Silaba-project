export interface AkunPemilik {
  id_akun: number;
  username: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message?: string;
  data: T;
}

export interface ApiErrorResponse {
  success?: false;
  message?: string;
  errors?: Record<string, string[]>;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface LoginResponseData {
  akun: AkunPemilik;
  token: string;
  token_type: 'Bearer';
}
