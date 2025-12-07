import ApiService from './ApiService'

export async function apiGetCustomersList<T, U extends Record<string, unknown>>(
    params: U,
) {
    return ApiService.fetchDataWithAxios<T>({
        url: '/v1/customers',
        method: 'get',
        params,
    })
}

export async function apiGetCustomer<T, U extends Record<string, unknown>>({
    id,
    ...params
}: U) {
    return ApiService.fetchDataWithAxios<T>({
        url: `/v1/customers/${id}`,
        method: 'get',
        params,
    })
}

export async function apiGetCustomerLog<T, U extends Record<string, unknown>>({
    ...params
}: U) {
    return ApiService.fetchDataWithAxios<T>({
        url: `/v1/customer/log`,
        method: 'get',
        params,
    })
}

export async function apiCreateCustomer<T, U extends Record<string, unknown>>(
    data: U,
) {
    return ApiService.fetchDataWithAxios<T>({
        url: '/v1/customers',
        method: 'post',
        data,
    })
}

export async function apiUpdateCustomerLeadStatus<T>(
    id: string,
    leadStatus: string,
) {
    return ApiService.fetchDataWithAxios<T>({
        url: `/v1/customers/${id}/lead-status`,
        method: 'put',
        data: { leadStatus },
    })
}

export async function apiUpdateCustomerProject<T>(
    id: string,
    projectData: {
        attachedVMs?: string[]
    },
) {
    return ApiService.fetchDataWithAxios<T>({
        url: `/v1/customers/${id}/project`,
        method: 'put',
        data: projectData,
    })
}

export async function apiAddCustomerProjectNote<T>(
    id: string,
    content: string,
) {
    return ApiService.fetchDataWithAxios<T>({
        url: `/v1/customers/${id}/project/notes`,
        method: 'post',
        data: { content },
    })
}

export async function apiDeleteCustomerProjectNote<T>(
    id: string,
    noteId: string,
) {
    return ApiService.fetchDataWithAxios<T>({
        url: `/v1/customers/${id}/project/notes/${noteId}`,
        method: 'delete',
    })
}
