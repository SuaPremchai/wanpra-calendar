import {test,expect} from '@playwright/test';
test('monthly calendar opens from home, uses Bangkok today and shows selected events',async ({page})=>{
 await page.clock.setFixedTime(new Date('2026-01-10T18:30:00Z'));
 const errors=[];
 page.on('pageerror', error => errors.push(error.message));
 await page.goto('./');
 await page.getByRole('link',{name:'ดูปฏิทินรายเดือน'}).click();
 await expect(page).toHaveURL(/\/wanpra-calendar\/calendar\.html$/);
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
 expect(errors).toEqual([]);
 await page.getByRole('link',{name:'ตั้งค่าการเตือน'}).click();
 await expect(page.locator('#builder')).toBeVisible();
});
test('missing calendar data gives a readable recovery message',async ({page})=>{
 await page.route('**/src/data/calendar-data.json',route=>route.fulfill({status:503}));
 await page.goto('./calendar.html');
 await expect(page.getByRole('status')).toContainText('โหลดข้อมูลปฏิทินไม่สำเร็จ');
 await expect(page.locator('#days')).toBeHidden();
 await expect(page.getByRole('link',{name:'ตั้งค่าการเตือน'})).toBeVisible();
});


test('monthly view uses the WanPra home brand and light and dark palette',async ({page})=>{
 await page.emulateMedia({colorScheme:'light'});
 await page.goto('./');
 const original=await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor);
 const logo=await page.locator('.brand-mark').getAttribute('src');
 await page.getByRole('link',{name:'ดูปฏิทินรายเดือน'}).click();
 await expect(page.locator('body')).toHaveCSS('background-color',original);
 await expect(page.locator('.calendar-nav .brand-mark')).toHaveAttribute('src',logo);
 await expect(page.locator('.day[aria-pressed="true"]')).toHaveCSS('background-color','rgb(255, 248, 232)');
 await page.emulateMedia({colorScheme:'dark'});
 await expect(page.locator('body')).toHaveCSS('background-color','rgb(12, 18, 32)');
 await expect(page.locator('.day[aria-pressed="true"]')).toHaveCSS('background-color','rgb(58, 47, 22)');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>innerWidth));
});
