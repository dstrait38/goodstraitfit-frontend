import { http, HttpResponse } from 'msw'

export const handlers = [
  // Auth
  http.post('/api/auth/login', async ({ request }) => {
    const body = await request.json() as { email: string; password: string }
    return HttpResponse.json({
      id: 1,
      email: body.email,
      username: 'testuser',
    })
  }),

  http.post('/api/auth/logout', () => {
    return new HttpResponse(null, { status: 204 })
  }),

  // Programs
  http.get('/api/programs', () => {
    return HttpResponse.json([
      { id: 1, name: 'Test Program', isActive: true },
    ])
  }),

  http.get('/api/programs/active', () => {
    return HttpResponse.json({
      id: 1,
      name: 'Test Program',
      isActive: true,
      weeks: [],
    })
  }),

  http.get('/api/programs/:id', ({ params }) => {
    return HttpResponse.json({
      id: Number(params.id),
      name: 'Test Program',
      weeks: [],
    })
  }),

  http.post('/api/programs', async ({ request }) => {
    const body = await request.json() as { name: string }
    return HttpResponse.json({
      id: 1,
      name: body.name,
      isActive: false,
      weeks: [],
    }, { status: 201 })
  }),

  // Session Logs (V1 API)
  http.post('/api/v1/session-logs', async ({ request }) => {
    const body = await request.json() as Record<string, unknown>
    return HttpResponse.json({
      id: 1,
      userId: 1,
      startedAt: new Date().toISOString(),
      totalVolume: 0,
      totalSets: 0,
      exercisesCompleted: 0,
      sets: [],
      ...body,
    }, { status: 201 })
  }),

  http.get('/api/v1/session-logs', () => {
    return HttpResponse.json([
      {
        id: 1,
        userId: 1,
        name: 'Test Session',
        startedAt: new Date().toISOString(),
        totalVolume: 0,
        totalSets: 0,
        exercisesCompleted: 0,
        sets: [],
      },
    ])
  }),

  http.get('/api/v1/session-logs/:id', ({ params }) => {
    return HttpResponse.json({
      id: Number(params.id),
      userId: 1,
      name: 'Test Session',
      startedAt: new Date().toISOString(),
      totalVolume: 0,
      totalSets: 0,
      exercisesCompleted: 0,
      sets: [],
    })
  }),

  http.patch('/api/v1/session-logs/:id', async ({ params, request }) => {
    const body = await request.json() as Record<string, unknown>
    return HttpResponse.json({
      id: Number(params.id),
      userId: 1,
      completedAt: new Date().toISOString(),
      ...body,
    })
  }),

  // Set Logs
  http.post('/api/v1/session-logs/:sessionLogId/sets', async ({ request }) => {
    const body = await request.json() as Record<string, unknown>
    return HttpResponse.json({
      id: 1,
      performedAt: new Date().toISOString(),
      isPR: false,
      ...body,
    }, { status: 201 })
  }),

  // Exercise History
  http.get('/api/v1/exercises/:name/history', () => {
    return HttpResponse.json([
      {
        id: 1,
        exerciseName: 'Bench Press',
        exerciseType: 'resistance',
        setNumber: 1,
        orderInSession: 1,
        performedAt: new Date().toISOString(),
        weight: 225,
        weightUnit: 'lbs',
        reps: 8,
        isPR: false,
      },
    ])
  }),

  // Personal Records
  http.get('/api/v1/exercises/:name/personal-records', () => {
    return HttpResponse.json([
      {
        id: 1,
        exerciseName: 'Bench Press',
        prType: '1rm',
        value: 315,
        valueUnit: 'lbs',
        achievedAt: new Date().toISOString(),
        isCurrent: true,
      },
    ])
  }),

  http.get('/api/v1/personal-records', () => {
    return HttpResponse.json([
      {
        id: 1,
        exerciseName: 'Bench Press',
        prType: '1rm',
        value: 315,
        valueUnit: 'lbs',
        achievedAt: new Date().toISOString(),
        isCurrent: true,
      },
    ])
  }),

  // User Exercises
  http.get('/api/user-exercises', () => {
    return HttpResponse.json([
      {
        id: 1,
        name: 'Bench Press',
        exerciseType: 'resistance',
        lastUsedAt: new Date().toISOString(),
      },
    ])
  }),

  // Exercise Search
  http.get('/api/exercises/search', ({ request }) => {
    const url = new URL(request.url)
    const query = url.searchParams.get('query') || ''
    return HttpResponse.json([
      { id: 1, name: `${query} Match`, exerciseType: 'resistance' },
    ])
  }),

  // Progress (grouped for charts)
  http.get('/api/progress/:exerciseName/grouped', ({ params }) => {
    return HttpResponse.json({
      exerciseName: params.exerciseName,
      exerciseType: 'resistance',
      groups: {
        '3x10': [
          {
            id: 1,
            performedAt: new Date().toISOString(),
            weight: 225,
            weightUnit: 'lbs',
          },
        ],
      },
    })
  }),
]
