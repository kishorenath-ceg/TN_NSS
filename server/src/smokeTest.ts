import assert from 'node:assert/strict'
import { createApp } from './app.js'
import { config } from './config.js'
import { initDatabase } from './db/repository.js'
import { runSeed } from './seed.js'

async function runTests() {
  config.demoMasterPassword = 'test-master-password'
  config.demoUnitPassword = 'test-unit-password'

  const mode = await initDatabase()
  const seeded = await runSeed(true)
  assert.equal(seeded.units, 400, 'Should seed exactly 400 NSS units')
  assert.equal(seeded.users, 401, 'Should seed 1 master + 400 unit users')

  const app = createApp()
  const server = app.listen(0)
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const baseUrl = `http://127.0.0.1:${address.port}`

  try {
    // 1. Public stats & 4 main Anna University Campuses (CEG, MIT, SAP, ACET)
    const statsRes = await fetch(`${baseUrl}/api/public/stats`)
    assert.equal(statsRes.status, 200)
    const stats = (await statsRes.json()) as { totalUnits: number; totalColleges: number; regions: unknown[] }
    assert.equal(stats.totalUnits, 400)
    assert.equal(stats.totalColleges, 292)
    assert.equal(stats.regions.length, 5)

    const campusesRes = await fetch(`${baseUrl}/api/public/campuses`)
    assert.equal(campusesRes.status, 200)
    const campuses = (await campusesRes.json()) as Array<{ slug: string; units: unknown[] }>
    assert.deepEqual(campuses.map((c) => c.slug), ['ceg', 'mit', 'sap', 'acet'])
    assert.equal(campuses[0].units.length, 12, 'CEG must list 12 units')
    assert.equal(campuses[1].units.length, 7, 'MIT must list 7 units')
    assert.equal(campuses[2].units.length, 1, 'SAP must list 1 unit')
    assert.equal(campuses[3].units.length, 3, 'ACET must list 3 units')

    // 2. Unit login (CEG Unit 2: 202411002) & 7-day min Special Camp validation
    const unitLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '202411002', password: config.demoUnitPassword }),
    })
    assert.equal(unitLoginRes.status, 200)
    const unitAuth = (await unitLoginRes.json()) as { token: string; user: { role: string; unitCode: string } }
    assert.equal(unitAuth.user.unitCode, '202411002')

    const shortCampRes = await fetch(`${baseUrl}/api/units/202411002/camps`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${unitAuth.token}`,
      },
      body: JSON.stringify({
        adoptedVillage: 'Test Short Camp Village',
        startDate: '2026-02-01',
        endDate: '2026-02-04', // only 4 days -> MUST fail
        plannedCampers: 50,
      }),
    })
    assert.equal(shortCampRes.status, 400, 'Camps under 7 days must be rejected')

    const validCampRes = await fetch(`${baseUrl}/api/units/202411002/camps`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${unitAuth.token}`,
      },
      body: JSON.stringify({
        adoptedVillage: 'Thiruvallur Model Village',
        startDate: '2026-02-01',
        endDate: '2026-02-07', // 7 days -> MUST pass
        plannedCampers: 50,
      }),
    })
    assert.equal(validCampRes.status, 201, '7-day camp must be accepted')

    // 3. Test 50-student Regular Camp cap + Separate "Extra" Camp student workflow
    // Unit 202411003 starts with 8 seeded camp students; fill up to 50 regular, then 51st regular must fail!
    const u3Login = await (await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '202411003', password: config.demoUnitPassword }),
    })).json() as { token: string }

    for (let i = 9; i <= 50; i += 1) {
      const addRes = await fetch(`${baseUrl}/api/units/202411003/volunteers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${u3Login.token}`,
        },
        body: JSON.stringify({
          name: `Camp Camper ${i}`,
          registerNumber: `CEG2026R${i}`,
          attendedSpecialCamp: true,
          campQuota: 'regular',
        }),
      })
      assert.equal(addRes.status, 201, `Regular camper ${i} should succeed`)
    }

    const over50Res = await fetch(`${baseUrl}/api/units/202411003/volunteers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${u3Login.token}`,
      },
      body: JSON.stringify({
        name: 'Overflow Regular Student',
        registerNumber: 'CEG2026R51',
        attendedSpecialCamp: true,
        campQuota: 'regular',
      }),
    })
    assert.equal(over50Res.status, 400, '51st regular camp student must be blocked')

    // Now add via Extra option
    const extraRes = await fetch(`${baseUrl}/api/units/202411003/volunteers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${u3Login.token}`,
      },
      body: JSON.stringify({
        name: 'Extra Volunteer Beyond 50',
        registerNumber: 'CEG2026EX51',
        attendedSpecialCamp: true,
        campQuota: 'extra',
        extraReason: 'Medical & First-Aid Coordinator approved by Principal',
      }),
    })
    assert.equal(extraRes.status, 201, 'Extra camp volunteer beyond 50 must succeed')

    // 4. PO sends verification request message to Master for Unit 202411003
    const reqMsgRes = await fetch(`${baseUrl}/api/units/202411003/request-verification`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${u3Login.token}`,
      },
      body: JSON.stringify({
        message: '50 regular + 1 extra volunteer ready for verification.',
      }),
    })
    assert.equal(reqMsgRes.status, 201)
    const createdMsg = (await reqMsgRes.json()) as { _id: string; regularCampCount: number; extraCampCount: number }
    assert.equal(createdMsg.regularCampCount, 50)
    assert.equal(createdMsg.extraCampCount, 1)

    // 5. Master login -> view enriched units -> verify message & all students in Unit 202411003
    const masterAuth = (await (await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: config.demoMasterEmail, password: config.demoMasterPassword }),
    })).json()) as { token: string }

    const verifyMsgRes = await fetch(`${baseUrl}/api/master/messages/${createdMsg._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${masterAuth.token}`,
      },
      body: JSON.stringify({
        status: 'verified',
        masterReply: 'Verified all 50 regular + 1 extra campers!',
      }),
    })
    assert.equal(verifyMsgRes.status, 200)

    // 6. Verify unique individual certificate numbers (202600001...) — ONLY 50 Regular campers approved by general unit verification; Extra student stays locked until PO requests & Master grants permission!
    const u3Vols = (await (await fetch(`${baseUrl}/api/units/202411003/volunteers`, {
      headers: { Authorization: `Bearer ${u3Login.token}` },
    })).json()) as Array<{
      _id: string
      registerNumber: string
      campQuota: string
      extraCertPermission?: string
      certificateSlNo?: string
    }>
    const regVols = u3Vols.filter((v) => v.campQuota !== 'extra' && v.certificateSlNo)
    const extraVol = u3Vols.find((v) => v.registerNumber === 'CEG2026EX51')
    assert.ok(regVols.length >= 50, 'All 50 regular campers must receive individual cert numbers')
    assert.ok(extraVol, 'Extra camper CEG2026EX51 must exist')
    assert.equal(extraVol.extraCertPermission, 'not_requested', 'Extra student must NOT be auto-approved before PO request')

    const regCertNums = regVols.map((v) => v.certificateSlNo!)
    assert.equal(new Set(regCertNums).size, regCertNums.length, 'Every certificate number must be unique')
    assert.ok(regCertNums.every((c) => /^2026\d{5,}$/.test(c)), 'Certificate numbers must follow 202600001 format')

    // Also test sample volunteers excel download endpoint
    const sampleXlsxRes = await fetch(`${baseUrl}/api/public/sample-volunteers-excel.xlsx`)
    assert.equal(sampleXlsxRes.status, 200)

    // Must block PO certificate download until Special Camp is verified AND completed (endDate <= today)
    const blockedBeforeCampRes = await fetch(`${baseUrl}/api/units/202411003/certificates.pdf`, {
      headers: { Authorization: `Bearer ${u3Login.token}` },
    })
    assert.equal(blockedBeforeCampRes.status, 403, 'Certificates must stay locked before completing a verified camp')

    // Master preview must succeed even before camp completion
    const masterPreviewRes = await fetch(`${baseUrl}/api/units/202411003/certificates.pdf?preview=1`, {
      headers: { Authorization: `Bearer ${masterAuth.token}` },
    })
    assert.equal(masterPreviewRes.status, 200, 'Master preview must work before final download unlock')

    // Submit a future/ongoing camp for 202411003 & verify it -> still blocked until endDate passes!
    const futureCamp = (await (await fetch(`${baseUrl}/api/units/202411003/camps`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${u3Login.token}`,
      },
      body: JSON.stringify({
        adoptedVillage: 'Ongoing Camp Village',
        startDate: '2027-02-01',
        endDate: '2027-02-07',
        plannedCampers: 50,
      }),
    })).json()) as { _id: string }
    await fetch(`${baseUrl}/api/master/verify/camp/${futureCamp._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${masterAuth.token}`,
      },
      body: JSON.stringify({ status: 'verified', remarks: 'Upcoming camp approved' }),
    })
    const blockedOngoingRes = await fetch(`${baseUrl}/api/units/202411003/certificates.pdf`, {
      headers: { Authorization: `Bearer ${u3Login.token}` },
    })
    assert.equal(blockedOngoingRes.status, 403, 'Certificates must stay locked while camp endDate is in the future')

    // Complete a 7-day camp (past endDate) and verify it -> NOW Regular certificates unlock!
    const completedCamp = (await (await fetch(`${baseUrl}/api/units/202411003/camps`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${u3Login.token}`,
      },
      body: JSON.stringify({
        adoptedVillage: 'Completed Model Village',
        startDate: '2026-01-10',
        endDate: '2026-01-16',
        plannedCampers: 50,
      }),
    })).json()) as { _id: string }
    await fetch(`${baseUrl}/api/master/verify/camp/${completedCamp._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${masterAuth.token}`,
      },
      body: JSON.stringify({ status: 'verified', remarks: 'Completed camp verified' }),
    })

    const u3CertRes = await fetch(`${baseUrl}/api/units/202411003/certificates.pdf`, {
      headers: { Authorization: `Bearer ${u3Login.token}` },
    })
    assert.equal(u3CertRes.status, 200, 'Regular certificates must unlock once verified camp is completed')

    // Even after camp finishes, Extra student CEG2026EX51 is BLOCKED until PO requests & Master grants permission!
    const blockedExtraCertRes = await fetch(
      `${baseUrl}/api/units/202411003/certificates.pdf?volunteerId=${extraVol._id}`,
      { headers: { Authorization: `Bearer ${u3Login.token}` } },
    )
    assert.equal(blockedExtraCertRes.status, 403, 'Extra student certificate must be blocked before Master permission')

    // Master cannot grant permission before PO sends request
    const earlyGrantRes = await fetch(`${baseUrl}/api/master/verify/extra-students/202411003`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${masterAuth.token}`,
      },
      body: JSON.stringify({ status: 'verified', remarks: 'Early try' }),
    })
    assert.equal(earlyGrantRes.status, 400, 'Master permission requires PO Extra request first')

    // PO sends Extra Student Certificate Request -> Master verifies & grants permission -> Extra cert unlocks!
    const poExtraReqRes = await fetch(`${baseUrl}/api/units/202411003/request-extra-certificates`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${u3Login.token}`,
      },
      body: JSON.stringify({
        message: 'Requesting Master permission for 1 Extra volunteer on medical support duty.',
      }),
    })
    assert.equal(poExtraReqRes.status, 201)

    const masterGrantRes = await fetch(`${baseUrl}/api/master/verify/extra-students/202411003`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${masterAuth.token}`,
      },
      body: JSON.stringify({
        status: 'verified',
        remarks: 'Verified and permission granted for Extra volunteer.',
      }),
    })
    assert.equal(masterGrantRes.status, 200)

    const unlockedExtraCertRes = await fetch(
      `${baseUrl}/api/units/202411003/certificates.pdf?volunteerId=${extraVol._id}`,
      { headers: { Authorization: `Bearer ${u3Login.token}` } },
    )
    assert.equal(unlockedExtraCertRes.status, 200, 'Extra student certificate must unlock once Master grants permission')
    const certBuf = Buffer.from(await unlockedExtraCertRes.arrayBuffer())
    assert.ok(certBuf.subarray(0, 5).toString('ascii') === '%PDF-', 'PO must download valid Extra certificate PDF after Master permission')

    // Verify Master Camp Attendance Student List Excel & PDF downloads (unit & statewide)
    const unitCampXlsx = await fetch(`${baseUrl}/api/master/units/202411003/camp-students.xlsx`, {
      headers: { Authorization: `Bearer ${masterAuth.token}` },
    })
    assert.equal(unitCampXlsx.status, 200)
    const unitCampPdf = await fetch(`${baseUrl}/api/master/units/202411003/camp-students.pdf`, {
      headers: { Authorization: `Bearer ${masterAuth.token}` },
    })
    assert.equal(unitCampPdf.status, 200)
    assert.ok(Buffer.from(await unitCampPdf.arrayBuffer()).subarray(0, 5).toString('ascii') === '%PDF-')
    const stateCampXlsx = await fetch(`${baseUrl}/api/master/camps/students.xlsx?region=ALL`, {
      headers: { Authorization: `Bearer ${masterAuth.token}` },
    })
    assert.equal(stateCampXlsx.status, 200)
    const fsModule = await import('node:fs')
    const osModule = await import('node:os')
    const pathModule = await import('node:path')
    fsModule.writeFileSync(pathModule.join(osModule.tmpdir(), 'tn-nss-cert-preview.pdf'), certBuf)

    // 7. Master smart search for 'blood donated' + consolidated PDF & XLSX
    const bloodData = (await (await fetch(`${baseUrl}/api/master/activities/search?q=blood+donated`, {
      headers: { Authorization: `Bearer ${masterAuth.token}` },
    })).json()) as { summary: { totalEvents: number; totalBloodUnits: number } }
    assert.ok(bloodData.summary.totalEvents >= 4)

    const pdfReportRes = await fetch(
      `${baseUrl}/api/master/activities/consolidated-report.pdf?q=blood+donated`,
      { headers: { Authorization: `Bearer ${masterAuth.token}` } },
    )
    assert.equal(pdfReportRes.status, 200)
    assert.ok(Buffer.from(await pdfReportRes.arrayBuffer()).subarray(0, 5).toString('ascii') === '%PDF-')

    // 8. CMS No-Code update + News CRUD test
    const cmsGet = (await (await fetch(`${baseUrl}/api/public/site-config`)).json()) as { heroTitle: string }
    const updatedTitle = 'Tamil Nadu NSS · Anna University Portal'
    const cmsPut = await fetch(`${baseUrl}/api/master/cms/site-config`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${masterAuth.token}`,
      },
      body: JSON.stringify({ heroTitle: updatedTitle }),
    })
    assert.equal(cmsPut.status, 200)
    const cmsAfter = (await (await fetch(`${baseUrl}/api/public/site-config`)).json()) as { heroTitle: string }
    assert.equal(cmsAfter.heroTitle, updatedTitle)
    // restore original title
    await fetch(`${baseUrl}/api/master/cms/site-config`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${masterAuth.token}`,
      },
      body: JSON.stringify({ heroTitle: cmsGet.heroTitle }),
    })

    const createNewsRes = await fetch(`${baseUrl}/api/master/cms/news`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${masterAuth.token}`,
      },
      body: JSON.stringify({
        title: 'Test CMS Circular',
        summary: 'Automated CMS news verification',
        category: 'Circular',
        cardColor: 'terracotta',
      }),
    })
    assert.equal(createNewsRes.status, 201)
    const createdNews = (await createNewsRes.json()) as { _id: string }
    const editNewsRes = await fetch(`${baseUrl}/api/master/cms/news/${createdNews._id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${masterAuth.token}`,
      },
      body: JSON.stringify({ title: 'Updated Test CMS Circular' }),
    })
    assert.equal(editNewsRes.status, 200)
    await fetch(`${baseUrl}/api/master/cms/news/${createdNews._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${masterAuth.token}` },
    })

    console.log(
      `[TEST PASS] All 8 automated test cases (400 units, 4 campuses, 7-day camp rule, 50-student limit + Extra quota, PO->Master verification messaging, Certificate PDF, Blood Donation report, CMS CRUD) passed (${mode} mode)!`,
    )
  } finally {
    server.close()
  }
}

runTests().catch((err) => {
  console.error('[TEST FAIL]', err)
  process.exit(1)
})
