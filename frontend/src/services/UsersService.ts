import ApiService from './ApiService'

export interface AdminUser {
    id: string
    email: string
    name: string
    roles: string[]
    status: string
    emailVerified: boolean
    profile?: {
        phone?: string
        department?: string
        jobTitle?: string
        timezone?: string
        language?: string
    }
    permissions?: {
        canManageUsers?: boolean
        canManageRoles?: boolean
        canManageLeads?: boolean
        canManageVMs?: boolean
        canViewAnalytics?: boolean
        canManageSettings?: boolean
    }
    createdAt: string
    updatedAt?: string
    metadata?: {
        lastLogin?: string | null
        loginCount?: number
    }
}

export interface GetAdminsResponse {
    success: boolean
    data: {
        admins: AdminUser[]
        pagination: {
            page: number
            limit: number
            total: number
            totalPages: number
        }
    }
}

export interface CreateAdminRequest {
    email: string
    password: string
    name: string
    roles?: string[]
}

export interface CreateAdminResponse {
    success: boolean
    message: string
    user: AdminUser
}

export interface UpdateAdminRequest {
    email: string
    name: string
    roles: string[]
}

export interface UpdateAdminResponse {
    success: boolean
    message: string
    user: AdminUser
}

export async function apiGetAdmins<T = GetAdminsResponse, U extends Record<string, unknown> = Record<string, unknown>>(
    params?: U,
) {
    return ApiService.fetchDataWithAxios<T>({
        url: '/v1/users/admins',
        method: 'get',
        params,
    })
}

export async function apiCreateAdmin<T = CreateAdminResponse>(data: CreateAdminRequest) {
    return ApiService.fetchDataWithAxios<T>({
        url: '/v1/users/admins',
        method: 'post',
        data,
    })
}

export async function apiUpdateAdmin<T = UpdateAdminResponse>(id: string, data: UpdateAdminRequest) {
    return ApiService.fetchDataWithAxios<T>({
        url: `/v1/users/admins/${id}`,
        method: 'put',
        data,
    })
}

