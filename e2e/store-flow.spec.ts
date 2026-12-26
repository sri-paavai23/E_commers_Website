import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@example.com";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "AdminPass123!";

test.describe("Storefront & Admin end-to-end flow", () => {
  test("customer browses, adds to cart, checks out, and admin updates order status", async ({
    page,
  }) => {
    // 1. Browse home page and verify categories load
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const firstCategoryLink = page.locator('#categories a[href^="/category/"]').first();
    await expect(firstCategoryLink).toBeVisible();
    await firstCategoryLink.click();

    // 2. Category page: wait for products and add an in-stock product to cart
    await expect(page).toHaveURL(/\/category\/.+/);
    const addButton = page
      .locator("article")
      .getByRole("button", { name: /add .* to cart/i })
      .first();
    await expect(addButton).toBeVisible();
    await addButton.click();

    // 3. Open Cart Drawer -> Proceed to Checkout
    const cartButton = page.getByRole("button", {
      name: /open shopping cart/i,
    });
    await cartButton.click();
    await page.getByRole("link", { name: /proceed to checkout/i }).click();
    await expect(page).toHaveURL(/\/checkout/);

    // 4. Fill customer delivery form and submit order
    await page.getByLabel(/full name/i).fill("E2E Shopper");
    await page.getByLabel(/phone number/i).fill("9876543210");
    await page.getByLabel(/email/i).fill("e2e@example.com");
    await page.getByLabel(/delivery address/i).fill("120 Residency Road");
    await page.getByLabel(/city/i).fill("Bengaluru");
    await page.getByLabel(/pincode/i).fill("560025");
    await page.getByLabel(/delivery note/i).fill("Leave at front desk");

    await page.getByRole("button", { name: /place order/i }).click();

    // 5. Verify redirect to /order-success/[orderNumber] and exact message
    await expect(page).toHaveURL(/\/order-success\/ORD-\d{4,}/);
    await expect(
      page.getByText(
        "Thank you! Our team will contact you shortly to confirm your order."
      )
    ).toBeVisible();

    const orderBadgeText = await page.getByText(/Order #ORD-\d{4,}/).textContent();
    const orderNumber = orderBadgeText?.match(/ORD-\d{4,}/)?.[0];
    expect(orderNumber).toBeTruthy();

    // 6. Admin login
    await page.goto("/admin/login");
    await page.getByLabel(/^email$/i).fill(ADMIN_EMAIL);
    await page.getByLabel(/^password$/i).fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/admin$/);

    // 7. Navigate to Orders, locate the new order, and open its detail page
    await page.getByRole("link", { name: /^orders$/i }).click();
    await expect(page).toHaveURL(/\/admin\/orders/);

    const orderLink = page.getByRole("link", { name: orderNumber! }).first();
    await expect(orderLink).toBeVisible();
    await orderLink.click();
    await expect(page).toHaveURL(/\/admin\/orders\/[a-f0-9]{24}/);

    // 8. Change status from NEW -> CONFIRMED and save
    await page.getByRole("combobox", { name: /order status/i }).click();
    await page.getByRole("option", { name: "CONFIRMED" }).click();
    await page
      .getByLabel(/internal admin notes/i)
      .fill("Confirmed via E2E verification");
    await page.getByRole("button", { name: /save updates/i }).click();

    await expect(page.getByText(/updated order/i)).toBeVisible();
    await page.reload();
    await expect(page.getByText("CONFIRMED").first()).toBeVisible();
  });
});
