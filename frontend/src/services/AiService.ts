import ApiService from './ApiService'

export async function apiPostChat<T>(data: {
    prompt: string
    sessionId?: string
}) {
    return ApiService.fetchDataWithAxios<T>({
        url: '/v1/ai/chat',
        method: 'post',
        data,
    })
}

export async function apiGetChatHistory<T>() {
    return ApiService.fetchDataWithAxios<T>({
        url: '/v1/ai/chat/history',
        method: 'get',
    })
}

export async function apiGetImages<T, U extends Record<string, unknown>>(
    params: U,
) {
    return ApiService.fetchDataWithAxios<T>({
        url: '/ai/images',
        method: 'get',
        params,
    })
}

export async function apiPostImages<T, U extends Record<string, unknown>>(
    data: U,
) {
    return ApiService.fetchDataWithAxios<T>({
        url: '/ai/images',
        method: 'post',
        data,
    })
}

export async function apiGetAdminPrompt<T>() {
    return ApiService.fetchDataWithAxios<T>({
        url: '/v1/ai/admin/prompt',
        method: 'get',
    })
}

export async function apiSaveAdminPrompt<T>(data: { prompt: string }) {
    return ApiService.fetchDataWithAxios<T>({
        url: '/v1/ai/admin/prompt',
        method: 'post',
        data,
    })
}

export async function apiDeleteAdminPrompt<T>() {
    return ApiService.fetchDataWithAxios<T>({
        url: '/v1/ai/admin/prompt',
        method: 'delete',
    })
}
