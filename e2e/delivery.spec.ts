import { expect, test } from "@playwright/test"

for (const address of ["http://localhost:3000", "http://127.0.0.1:3000"]) {
  test(`the site reaches the API from ${address}, and its security policy blocks nothing`, async ({
    page,
  }) => {
    const problems: string[] = []
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text())
    })
    page.on("pageerror", (error) => problems.push(error.message))

    const answer = page.waitForResponse("http://localhost:8100/api/v1/users?*")
    await page.goto(address)

    const { total } = await (await answer).json()
    await expect(page.getByRole("heading", { name: /^Members/ })).toHaveText(
      `Members${new Intl.NumberFormat("en").format(total)}`
    )
    expect(problems).toEqual([])
  })
}

test("the page of any address is served, but not a missing file", async ({
  request,
}) => {
  const page = await request.get("/users/123")
  expect(page.status()).toBe(200)
  expect(page.headers()["x-robots-tag"]).toContain("noindex")
  expect(page.headers()["cache-control"]).toBe("no-cache")

  expect(page.headers()["content-security-policy"]).toContain(
    "connect-src 'self' http://localhost:8100;"
  )

  expect((await request.get("/assets/missing.js")).status()).toBe(404)
})

test("the container gives its version and the address of the API", async ({
  request,
}) => {
  const health = await request.get("/health/live")
  expect(await health.json()).toEqual({ status: "ok", version: "0.0.0" })

  const config = await request.get("/config.js")
  expect(await config.text()).toContain('apiUrl: "http://localhost:8100"')
  expect(config.headers()["cache-control"]).toBe("no-store")
})

test("the files whose name changes with their content are kept by browsers", async ({
  request,
}) => {
  const html = await (await request.get("/")).text()
  const script = html.match(/\/assets\/[^"]+\.js/)![0]

  const response = await request.get(script)

  expect(response.headers()["cache-control"]).toContain("immutable")
  expect(response.headers()["content-encoding"]).toBe("gzip")
})
