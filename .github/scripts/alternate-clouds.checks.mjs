import assert from 'node:assert/strict'
import test from 'node:test'
import { release, smoke } from './alternate-clouds.mjs'

const webId = 'cmugajvw581bocp1soeef4vq1'
const TREE = 'a'.repeat(40)
const IMAGE_DIGEST = 'sha256:' + 'e'.repeat(64)
const image = 'ghcr.io/alternatefutures/web-alternatefutures.ai@' + IMAGE_DIGEST
const policy = { maxBudgetUsd: 1, runtimeMinutes: 120, expiresAt: new Date(Date.now()+119*60000).toISOString() }

function fixture(mode = 'preview', ready = false) {
  const live = { id:webId, slug:'alternate-futures-website', hostnames:['www.alternatefutures.ai','alternatefutures.ai'], containerPort:3000, dockerImage:'previous', activeAkashDeployment:{id:'prior', status:'ACTIVE', image:'previous'} }
  const preview = { id:'preview', name:'af-web-review-' + TREE.slice(0,16), slug:'af-web-review-123', hostnames:['af-web-review-123-app.alternatefutures.ai'], containerPort:3000, envVars:[], dockerImage:image }
  const services = ready ? [live,preview] : [live]
  const history = { [webId]:[], preview: ready ? [{id:'up',status:'ACTIVE',serviceId:'preview',policy,image}] : [] }
  if (ready) preview.activeAkashDeployment = history.preview[0]
  const receipt = {tree:TREE, imageDigest:IMAGE_DIGEST, serviceId:preview.id, deploymentId:'up'}
  const calls = []
  const env = { MODE:mode, AF_ORG_ID:'MJ2XOZuDV31PX55QFth9D', AF_PROJECT_ID:'cmuga33bi7zwdcp1sw31e14c7', AF_SERVICE_ID:webId, TREE, IMAGE_DIGEST, AF_PREVIEWS_ENABLED:'true' }
  const api = async (query, {serviceId, input}) => {
    const action = query.split(' ')[1].split('(')[0]
    if (action === 'Project') return {project:{id:env.AF_PROJECT_ID,organizationId:env.AF_ORG_ID}}
    if (action === 'Registry') return {serviceRegistry:services.map(s=>({...s}))}
    if (action === 'History') return {akashDeployments:history[serviceId]}
    if (action === 'Validate') return {previewAkashDeployment:{valid:true}}
    if (action === 'Create') {
      calls.push('create')
      services.push(preview)
      return {createService:preview}
    }
    if (action === 'Select') {
      calls.push('pin-' + (serviceId===webId?'web':serviceId))
      const target = services.find(s => s.id===serviceId)
      target.dockerImage = input.dockerImage
      return {updateService:target}
    }
    if (action === 'Deploy') {
      calls.push('deploy-' + (input.serviceId===webId?'web':input.serviceId))
      if (input.serviceId === 'preview') {
        assert.equal(input.policy.maxBudgetUsd, 1)
        assert.equal(input.policy.runtimeMinutes, 120)
      } else assert.equal(input.policy, undefined)
      const d = {id:'new', serviceId:input.serviceId, status:'ACTIVE', image, policy}
      services.find(s => s.id === input.serviceId).activeAkashDeployment = d
      history[input.serviceId].push(d)
      return {deployToAkash:d}
    }
    throw new Error('Unexpected operation ' + action)
  }
  const probe = async host => { calls.push(host) }
  return {services, calls, env, api, probe, history, receipt, wait:async()=>{}}
}

test('preview creates only a capped preview and checks its URL', async () => {
  const f = fixture()
  await release(f)
  assert.deepEqual(f.calls, ['create','deploy-preview','af-web-review-123-app.alternatefutures.ai'])
})
test('an identical retry reuses the verified preview', async () => {
  const f = fixture('preview', true)
  await release(f)
  assert.deepEqual(f.calls, ['af-web-review-123-app.alternatefutures.ai'])
})
test('billing disabled prevents service creation', async () => {
  const f = fixture()
  f.env.AF_PREVIEWS_ENABLED = 'false'
  await assert.rejects(release(f), /billing/)
  assert.equal(f.calls.length, 0)
})
test('a release probes the exact preview before touching production and checks both domains', async () => {
  const f = fixture('promote',true)
  await release(f)
  assert.deepEqual(f.calls, ['af-web-review-123-app.alternatefutures.ai','pin-web','deploy-web','www.alternatefutures.ai','alternatefutures.ai'])
})
test('a stale or absent preview never deploys production', async () => {
  for (const status of ['CLOSED','DEPLOYING','FAILED']) {
    const f = fixture('promote',true)
    f.history.preview[0].status = status
    await assert.rejects(release(f))
    assert.equal(f.calls.length,0)
  }
  await assert.rejects(release(fixture('promote')))
})
test('a mismatched image, unexpected domain, or failed probe prevents promotion', async () => {
  for (const change of [
    f=>{f.services[1].dockerImage = 'wrong'},
    f=>{f.services[1].hostnames.push('alternatefutures.ai')},
    f=>{f.services[1].envVars.push({key:'UNEXPECTED'})},
    f=>{f.probe = async()=>{ throw new Error('Probe failed') }},
    f=>{f.history.preview[0].policy = null},
    f=>{f.env.IMAGE_DIGEST = 'latest'}
  ]) {
    const f = fixture('promote',true)
    change(f)
    await assert.rejects(release(f))
    assert.equal(f.calls.length,0)
  }
})
test('HTTP success from the previous version is insufficient', async () => {
  await assert.rejects(smoke('example.invalid',TREE,async()=>({status:200,text:async()=>'old'})), /Unexpected response/)
})

test('a preview receipt records the exact service, deployment, digest and tree after HTTP checks', async () => {
  const f = fixture()
  let saved
  f.onVerified = data => { saved = data; f.calls.push('receipt') }
  await release(f)
  assert.deepEqual(saved, {...f.receipt,deploymentId:'new'})
  assert.equal(f.calls.at(-1), 'receipt')
})
test('rejects forged or stale receipts and cross-service deployments', async () => {
  for (const change of [
    f=>{delete f.receipt},
    f=>{f.receipt.tree = 'c'.repeat(40)},
    f=>{f.receipt.imageDigest = 'sha256:' + 'a'.repeat(64)},
    f=>{f.receipt.serviceId = 'web'},
    f=>{f.receipt.deploymentId = 'earlier'},
    f=>{f.history.preview[0].serviceId = 'web'},
    f=>{f.services[1].activeAkashDeployment = null},
  ]) {
    const f = fixture('promote', true)
    change(f)
    await assert.rejects(release(f))
    assert.deepEqual(f.calls, [])
  }
})
test('rejects expired, excessive and missing limits including when they change during checks', async () => {
  for (const data of [{maxBudgetUsd:2}, {runtimeMinutes:121}, {expiresAt:'invalid'},
    {expiresAt:new Date(0).toISOString()}, {expiresAt:new Date(Date.now()+140*60000).toISOString()}]) {
    const f = fixture('promote', true)
    f.probe = async () => { f.history.preview[0].policy = {...policy,...data} }
    await assert.rejects(release(f), /limit/)
    assert.deepEqual(f.calls, [])
  }
})
test('only an explicit renewal of a closed preview can start another lease', async () => {
  for (const status of ['CLOSED','DEPLOYING']) {
    const f = fixture('preview',true)
    f.history.preview[0].status = status
    f.services[1].activeAkashDeployment = null
    f.services[1].dockerImage = 'previous'
    await assert.rejects(release(f))
    f.env.AF_RENEW = 'true'
    if (status !== 'CLOSED') {
      await assert.rejects(release(f))
      assert.deepEqual(f.calls,[])
    } else {
      await release(f)
      assert.deepEqual(f.calls.slice(0,2),['pin-preview','deploy-preview'])
    }
  }
})
test('on failed preflight restore only the image selection and leave the running service alone', async () => {
  const f = fixture('promote',true)
  const api = f.api
  f.api = (q,v) => q.includes('query Validate') ? {previewAkashDeployment:{valid:false}} : api(q,v)
  await assert.rejects(release(f), /validation failed/)
  assert.deepEqual(f.calls.slice(1),['pin-web','pin-web'])
  assert.equal(f.services[0].dockerImage, 'previous')
  assert.equal(f.services[0].activeAkashDeployment.id, 'prior')
})
test('never select a new image if production changed during probes', async () => {
  const f = fixture('promote',true)
  f.probe = async () => { f.services[0].dockerImage = 'other' }
  await assert.rejects(release(f),/Production changed/)
  assert.deepEqual(f.calls,[])
})
test('if the provider drops the limits close only the newly created preview', async () => {
  const f = fixture()
  const api = f.api
  f.api = async (q,v) => {
    if (q.includes('mutation Close')) { f.calls.push('close-' + v.id); return {} }
    const result = await api(q,v)
    if (result.deployToAkash) result.deployToAkash.policy = null
    return result
  }
  await assert.rejects(release(f),/limit/)
  assert.deepEqual(f.calls,['create','deploy-preview','close-new'])
})
test('a failed URL check never produces a receipt', async () => {
  const f = fixture('preview',true)
  f.probe = async () => { throw new Error('unhealthy') }
  f.onVerified = () => f.calls.push('receipt')
  await assert.rejects(release(f), /unhealthy/)
  assert.deepEqual(f.calls,[])
})

test('preview and production robots headers cannot be swapped', async () => {
  const read = robots => async url => new Response(
    url.includes('af-release.txt') ? TREE : url.includes('rss.xml') ?
      '<rss><channel><item></item></channel></rss>' : '<h1>Alternate Futures</h1>',
    {headers:{'x-robots-tag':robots}})
  const preview = 'af-web-review-123-app.alternatefutures.ai'
  await smoke(preview,TREE,read('noindex, nofollow'))
  await smoke('www.alternatefutures.ai',TREE,read(''))
  await assert.rejects(smoke(preview,TREE,read('')), /requires noindex/)
  await assert.rejects(smoke('www.alternatefutures.ai',TREE,read('noindex')), /indexable/)
})
test('a rebuild of identical files reuses the verified image digest', async () => {
  const f = fixture('preview',true)
  f.env.IMAGE_DIGEST = 'sha256:' + 'd'.repeat(64)
  let receipt
  f.onVerified = data => { receipt = data }
  await release(f)
  assert.deepEqual(receipt,f.receipt)
  assert.ok(!f.calls.includes('deploy-preview'))
})
test('allow the platform agent alias on an isolated preview, reject custom aliases', async () => {
  const f = fixture('preview',true)
  f.services[1].hostnames.push('af-web-review-123-agent.alternatefutures.ai')
  await release(f)
  f.services[1].hostnames.push('blog.alternatefutures.ai')
  await assert.rejects(release(f),/Unsafe preview hostname/)
})
test('reject unrelated organizations, projects and production service IDs before any writes', async () => {
  for (const key of ['AF_ORG_ID','AF_PROJECT_ID','AF_SERVICE_ID']) {
    const f = fixture()
    f.env[key] = 'unrelated'
    await assert.rejects(release(f),/Alternate Futures website project/)
    assert.deepEqual(f.calls,[])
  }
  const f = fixture()
  const api = f.api
  f.api = (q,v) => q.includes('query Project') ? {project:{id:v.id,organizationId:'other'}} : api(q,v)
  await assert.rejects(release(f),/organization mismatch/)
  assert.deepEqual(f.calls,[])
})
test('a provider retry cannot extend the original two-hour deadline', async () => {
  const f = fixture()
  const api = f.api
  f.api = async (q,v) => {
    if (q.includes('mutation Close')) { f.calls.push('close-' + v.id); return {} }
    const r = await api(q,v)
    if (r.deployToAkash) {
      const initial = r.deployToAkash
      initial.status = 'FAILED'
      f.history.preview.push({...initial,id:'retry',parentDeploymentId:initial.id,status:'ACTIVE',
        policy:{...initial.policy,expiresAt:new Date(Date.parse(initial.policy.expiresAt)+30000).toISOString()}})
    }
    return r
  }
  await assert.rejects(release(f), /original deadline/)
  assert.deepEqual(f.calls,['create','deploy-preview','close-retry'])
})
