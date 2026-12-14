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
 await page.clock.setFixedTime(new Date('2026-12-15T03:00:00Z'));
 await page.emulateMedia({colorScheme:'light'});
 await page.goto('./settings.html');
 const original=await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor);
 const logo=await page.locator('.brand-mark').getAttribute('src');
 await page.getByRole('link',{name:'กลับปฏิทินรายเดือน'}).click();
 await expect(page.locator('body')).toHaveCSS('background-color',original);
 await expect(page.locator('.calendar-nav .brand-mark')).toHaveAttribute('src',logo);
 await expect(page.locator('.day[aria-current="date"] .day-number')).toHaveCSS('background-color','rgb(128, 97, 30)');
 await page.emulateMedia({colorScheme:'dark'});
 await expect(page.locator('body')).toHaveCSS('background-color','rgb(12, 18, 32)');
 await expect(page.locator('.day[aria-current="date"] .day-number')).toHaveCSS('background-color','rgb(240, 200, 110)');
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

test('month grid has readable event badges and distinct today/selection states',async ({page})=>{
 await page.clock.setFixedTime(new Date('2026-12-15T03:00:00Z'));
 await page.goto('./');
 await expect(page.locator('.month-year')).toHaveText('2569');
 const day15=page.locator('[data-date="2026-12-15"]');
 const day17=page.locator('[data-date="2026-12-17"]');
 await expect(day15).toHaveAttribute('aria-current','date');
 await expect(day17.locator('.day-chip.wanphra')).toHaveText('วันพระ');
 await day17.click();
 await expect(day17).toHaveAttribute('aria-pressed','true');
 await expect(day15).toHaveAttribute('aria-pressed','false');
 await expect(day15).toHaveAttribute('aria-current','date');
 await page.getByRole('button',{name:'ดูรายละเอียดวันที่เลือก'}).click();
 await expect(page.locator('#selected')).toBeFocused();
 await expect(page.locator('#events')).toContainText('วันพระ');
 await page.getByRole('button',{name:'วันนี้',exact:true}).click();
 await expect(day15).toBeFocused();
 expect(await page.locator('#days').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(7);
 const fonts = await day17.locator('.day-chip').evaluate(el => {
   const label=el.querySelector('.chip-full');
   return [el.scrollWidth <= el.clientWidth,label.scrollWidth <= label.clientWidth];
 });
 expect(fonts).toEqual([true,true]);
 await page.locator('#next').click();
 await page.locator('#next').click();
 const important=page.locator('[data-date="2027-02-21"]');
 await expect(important.locator('.day-chip.important')).toBeVisible();
 const name=await important.locator('.day-chip.important .chip-full').textContent();
 await expect(important).toHaveAccessibleName(new RegExp(name));
 await important.click();
 await expect(page.locator('#events')).toContainText(name);
});
