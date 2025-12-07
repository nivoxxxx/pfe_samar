import ApiService from './ApiService'

export type VM = {
    id: string
    name: string
    status: 'running' | 'stopped' | 'disabled'
    ipAddress: string
    cpu: number
    ram: number
    storage: number
    os: string
    createdAt: string
    lastStarted?: string
    lastStopped?: string
}

export type GetVMsResponse = {
    success: boolean
    vms: VM[]
}

export type GetVMResponse = {
    success: boolean
    vm: VM
}

export type CreateVMRequest = {
    name: string
    os: string
    ipAddress: string
    cpu: number
    ram: number
    storage: number
}

export type CreateVMResponse = {
    success: boolean
    vm: VM
}

export type VMActionResponse = {
    success: boolean
    message: string
    vm: VM
}

export async function apiGetVMs<T = GetVMsResponse>() {
    return ApiService.fetchDataWithAxios<T>({
        url: '/v1/vms',
        method: 'get',
    })
}

export async function apiGetVM<T = GetVMResponse>(id: string) {
    return ApiService.fetchDataWithAxios<T>({
        url: `/v1/vms/${id}`,
        method: 'get',
    })
}

export async function apiCreateVM<T = CreateVMResponse>(data: CreateVMRequest) {
    return ApiService.fetchDataWithAxios<T>({
        url: '/v1/vms',
        method: 'post',
        data,
    })
}

export async function apiStartVM<T = VMActionResponse>(id: string) {
    return ApiService.fetchDataWithAxios<T>({
        url: `/v1/vms/${id}/start`,
        method: 'post',
    })
}

export async function apiStopVM<T = VMActionResponse>(id: string) {
    return ApiService.fetchDataWithAxios<T>({
        url: `/v1/vms/${id}/stop`,
        method: 'post',
    })
}

export async function apiDisableVM<T = VMActionResponse>(id: string) {
    return ApiService.fetchDataWithAxios<T>({
        url: `/v1/vms/${id}/disable`,
        method: 'post',
    })
}

