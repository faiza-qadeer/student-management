
const { Builder, By, until } = require("selenium-webdriver");
const fs = require("fs");
const path = require("path");

const BASE_URL = "http://127.0.0.1:5000";

const screenshotDir = path.join(__dirname, "screenshots");
fs.mkdirSync(screenshotDir, { recursive: true });

async function runTest(driver, testName, testFunction) {
    try {
        await testFunction();
        console.log(`PASS: ${testName}`);
        return { testName, status: "PASS" };
    } catch (error) {
        console.log(`FAIL: ${testName}`);
        console.log(error.message);

        return { testName, status: "FAIL", error: error.message };
    }
}

async function saveScreenshot(driver, fileName) {
    const image = await driver.takeScreenshot();

    fs.writeFileSync(
        path.join(screenshotDir, fileName),
        image,
        "base64"
    );
}

async function main() {
    const driver = await new Builder()
        .forBrowser("chrome")
        .build();

    const results = [];

    try {
        await driver.manage().window().maximize();
        await driver.get(BASE_URL);

        // TEST 1: Dashboard and browser navigation
        results.push(await runTest(
            driver,
            "SEL-01: Dashboard and Students Navigation",
            async () => {
                const title = await driver.wait(
                    until.elementLocated(By.id("page-title")),
                    10000
                );

                await driver.wait(
                    until.elementTextIs(title, "Dashboard"),
                    10000
                );

                await driver.findElement(
                    By.css('.nav-link[data-page="students"]')
                ).click();

                await driver.wait(
                    until.elementTextIs(title, "Students"),
                    10000
                );

                await saveScreenshot(
                    driver,
                    "SEL-01-dashboard-navigation.png"
                );
            }
        ));

 
        // TEST 2: Search for an existing student
        results.push(await runTest(
            driver,
            "SEL-02: Search Existing Student",
            async () => {
                const search = await driver.wait(
                    until.elementLocated(By.id("search-input")),
                    10000
                );

                await search.clear();
                await search.sendKeys("task3_duplicate@example.com");

                // Re-fetch the table on every polling attempt
                await driver.wait(
                    async () => {
                        try {
                            const tbody = await driver.findElement(
                                By.id("students-tbody")
                            );

                            const tableText = await tbody.getText();

                            return tableText.includes(
                                "task3_duplicate@example.com"
                            );
                        } catch (error) {
                            return false;
                        }
                    },
                    15000,
                    "Existing student was not found"
                );

                await saveScreenshot(
                    driver,
                    "SEL-02-student-search.png"
                );
            }
        ));


        // TEST 3: Negative registration validation
        results.push(await runTest(
            driver,
            "SEL-03: Empty Student Form Validation",
            async () => {
                const search = await driver.findElement(
                    By.id("search-input")
                );

                await search.clear();

                await driver.findElement(
                    By.css('[onclick="openStudentModal()"]')
                ).click();

                const modal = await driver.wait(
                    until.elementLocated(By.id("student-modal")),
                    10000
                );

                await driver.wait(
                    until.elementIsVisible(modal),
                    10000
                );

                await driver.findElement(
                    By.css('[onclick="saveStudent()"]')
                ).click();

                const toast = await driver.wait(
                    until.elementLocated(By.id("toast")),
                    10000
                );

                await driver.wait(
                    until.elementIsVisible(toast),
                    10000
                );

                const message = await toast.getText();

                if (!message.includes("Please fill in all required fields.")) {
                    throw new Error(
                        `Unexpected validation message: ${message}`
                    );
                }

                await saveScreenshot(
                    driver,
                    "SEL-03-empty-form-validation.png"
                );
            }
        ));

    } finally {
        console.log("\n===== SELENIUM TEST SUMMARY =====");

        results.forEach(result => {
            console.log(`${result.testName}: ${result.status}`);
        });

        const passed = results.filter(
            result => result.status === "PASS"
        ).length;

        const failed = results.length - passed;

        console.log(`\nTotal: ${results.length}`);
        console.log(`Passed: ${passed}`);
        console.log(`Failed: ${failed}`);

        fs.writeFileSync(
            path.join(__dirname, "test-results.json"),
            JSON.stringify(results, null, 2)
        );

        await driver.quit();
    }
}

main().catch(error => {
    console.error("Selenium execution error:", error);
    process.exitCode = 1;
});
