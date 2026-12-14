import {test,expect} from '@playwright/test';
test('monthly calendar opens from home, uses Bangkok today and shows selected events',async ({page})=>{
 await page.clock.setFixedTime(new Date('2026-01-10T18:30:00Z'));
 const errors=[];
 page.on('pageerror', error => errors.push(error.message));
 await page.goto('./');
 await expect(page).toHaveURL(/\/wanpra-calendar\/$/);
 await expect(page.locator('#month-name')).toHaveText('มกราคม 2569');
 const current=page.locator('[aria-current=date]');
 await expect(current).toHaveAttribute('data-date','2026-01-11');
 await expect(page.locator('#events')).toContainText('วันพระ');
 await expect(page.getByRole('button',{name:'เดือนก่อนหน้า'})).toBeDisabled();
 await expect(page.locator('[data-date="2026-01-02"]')).toHaveCount(0);
 await page.locator('[data-date="2026-01-10"]').click();
 await expect(page.locator('#events')).toContainText('วันโกน');
 await page.keyboard.press('ArrowRight');
 await expect(current).toBeFocused();
 await page.getByRole('button',{name:'เดือนถัดไป'}).click();
 await expect(page.locator('#month-name')).toHaveText('กุมภาพันธ์ 2569');
 await page.getByRole('button',{name:'วันนี้',exact:true}).click();
 await expect(current).toBeFocused();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>window.innerWidth));
 await page.locator('[data-date="2026-01-12"]').click();
 await page.getByRole('button',{name:/วันพระถัดไป/}).click();
 await expect(page.locator('#events')).toContainText('วันพระ');
 expect(errors).toEqual([]);
 await page.getByRole('link',{name:'ตั้งเตือน / สมัครรับ'}).click();
 await expect(page.locator('#builder')).toBeVisible();
});
test('missing calendar data gives a readable recovery message',async ({page})=>{
 await page.route('**/src/data/calendar-data.json',route=>route.fulfill({status:503}));
 await page.goto('./');
 await expect(page.getByRole('status')).toContainText('โหลดข้อมูลปฏิทินไม่สำเร็จ');
 await expect(page.locator('#days')).toBeHidden();
 await expect(page.getByRole('link',{name:'ตั้งเตือน / สมัครรับ'})).toBeVisible();
});


test('monthly view uses the WanPra home brand and light and dark palette',async ({page})=>{
 await page.emulateMedia({colorScheme:'light'});
 await page.goto('./settings.html');
 const original=await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor);
 const logo=await page.locator('.brand-mark').getAttribute('src');
 await page.getByRole('link',{name:'กลับปฏิทินรายเดือน'}).click();
 await expect(page.locator('body')).toHaveCSS('background-color',original);
 await expect(page.locator('.calendar-nav .brand-mark')).toHaveAttribute('src',logo);
 await expect(page.locator('.day[aria-pressed="true"]')).toHaveCSS('background-color','rgb(255, 248, 232)');
 await page.emulateMedia({colorScheme:'dark'});
 await expect(page.locator('body')).toHaveCSS('background-color','rgb(12, 18, 32)');
 await expect(page.locator('.day[aria-pressed="true"]')).toHaveCSS('background-color','rgb(58, 47, 22)');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>innerWidth));
});

test('old calendar and setup URLs still reach the right view',async ({page})=>{
 await page.goto('./calendar.html');
 await expect(page).toHaveURL(/\/wanpra-calendar\/$/);
 await expect(page.locator('#days')).toBeVisible();
 await page.goto('./index.html#builder');
 await expect(page).toHaveURL(/\/wanpra-calendar\/settings\.html#builder$/);
 await expect(page.locator('#builder')).toBeVisible();
 await page.goto('./#faq');
 await expect(page).toHaveURL(/\/wanpra-calendar\/settings\.html#faq$/);
 await expect(page.locator('#faq')).toBeVisible();
});

test('calendar opens offline from the home entry and links to offline settings',async ({page,context})=>{
 await page.goto('./');
 await expect(page.locator('#days')).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
 // Under a controlled reload the network-first dataset is cached by our worker.
 await page.reload();
 await expect(page.locator('#days')).toBeVisible();
 await expect.poll(()=>page.evaluate(async ()=>Boolean(await caches.match(new URL('./src/data/calendar-data.json',location.href))))).toBe(true);
 await context.setOffline(true);
 await page.reload();
 await expect(page.locator('#days')).toBeVisible();
 await page.getByRole('link',{name:'ตั้งเตือน / สมัครรับ'}).click();
 await expect(page.locator('#summaryTypes')).toContainText('วันพระ');
});
