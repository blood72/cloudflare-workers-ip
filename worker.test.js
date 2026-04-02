import {describe, it, expect} from 'vitest'
import worker from './worker'

const BASE_URL = 'http://localhost'

async function fetchWorker(path = '/', options = {}) {
    const request = new Request(new URL(path, BASE_URL), {
        method: options.method ?? 'GET',
        headers: options.headers ?? {},
    })
    return worker.fetch(request)
}

describe('worker', () => {
    describe('GET /', () => {
        it('returns the client IP from CF-Connecting-IP header', async () => {
            const ip = '203.0.113.42'
            const response = await fetchWorker('/', {
                headers: {'CF-Connecting-IP': ip},
            })

            expect(response.status).toBe(200)
            expect(await response.text()).toBe(ip)
        })

        it('returns empty body when CF-Connecting-IP header is missing', async () => {
            const response = await fetchWorker('/')

            expect(response.status).toBe(200)
            expect(await response.text()).toBe('')
        })

        it('returns IPv6 addresses correctly', async () => {
            const ip = '2001:db8::1'
            const response = await fetchWorker('/', {
                headers: {'CF-Connecting-IP': ip},
            })

            expect(response.status).toBe(200)
            expect(await response.text()).toBe(ip)
        })
    })

    describe('GET /robots.txt', () => {
        it('returns robots.txt that disallows all crawlers', async () => {
            const response = await fetchWorker('/robots.txt')

            expect(response.status).toBe(200)
            expect(await response.text()).toBe('User-agent: *\nDisallow: /')
        })
    })

    describe('non-GET methods', () => {
        const methods = ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD']

        methods.forEach((method) => {
            it(`returns 405 for ${method} /`, async () => {
                const response = await fetchWorker('/', {method})

                expect(response.status).toBe(405)
                expect(await response.text()).toBe('Method Not Allowed')
            })

            it(`returns 405 for ${method} /robots.txt`, async () => {
                const response = await fetchWorker('/robots.txt', {method})

                expect(response.status).toBe(405)
                expect(await response.text()).toBe('Method Not Allowed')
            })

            it(`returns 405 for ${method} /unknown`, async () => {
                const response = await fetchWorker('/unknown', {method})

                expect(response.status).toBe(405)
                expect(await response.text()).toBe('Method Not Allowed')
            })
        })
    })

    describe('unknown paths', () => {
        it('returns 404 for unknown path', async () => {
            const response = await fetchWorker('/unknown')

            expect(response.status).toBe(404)
            expect(await response.text()).toBe('Not Found')
        })

        it('returns 404 for nested unknown paths', async () => {
            const response = await fetchWorker('/foo/bar/baz')

            expect(response.status).toBe(404)
            expect(await response.text()).toBe('Not Found')
        })

        it('returns 404 for paths with query parameters', async () => {
            const response = await fetchWorker('/something?key=value')

            expect(response.status).toBe(404)
            expect(await response.text()).toBe('Not Found')
        })
    })

    describe('response headers', () => {
        it('includes correct Content-Type header', async () => {
            const response = await fetchWorker('/')

            expect(response.headers.get('Content-Type')).toBe('text/plain; charset=utf-8')
        })

        it('includes no-cache Cache-Control header', async () => {
            const response = await fetchWorker('/')

            expect(response.headers.get('Cache-Control')).toBe('no-cache, no-store, must-revalidate')
        })

        it('includes X-Content-Type-Options nosniff header', async () => {
            const response = await fetchWorker('/')

            expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
        })

        it('includes security headers on 404 responses', async () => {
            const response = await fetchWorker('/unknown')

            expect(response.headers.get('Content-Type')).toBe('text/plain; charset=utf-8')
            expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
        })

        it('includes security headers on 405 responses', async () => {
            const response = await fetchWorker('/', {method: 'POST'})

            expect(response.headers.get('Content-Type')).toBe('text/plain; charset=utf-8')
            expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
        })
    })
})
