const express = require('express');
const dataController = require("../controllers/dataController")
const salesController = require("../controllers/salesController")
const gemsController = require('../controllers/gemsController');
const inventoryController = require('../controllers/inventoryController');
const catalogController = require('../controllers/catalogController');
const clientController = require("../controllers/clientController")
const dashboardController = require("../controllers/dashboardController")
const dashboardController2 = require("../controllers/dashboardController2")

const authenticationMiddleware = require('../middleware/authenticationMiddleware');



const router = express.Router();

router.post('/getSalesReport', salesController.getSalesReport);

router.post('/getSalesReport2', salesController.getSalesReport2);

router.post('/getSalesReportByClient', salesController.getSalesPerClient)
router.post('/getSalesByCategory', salesController.getSalesByCategory) // grouped by category
router.post('/getSalesPerSource', salesController.getSalesPerSource) // per source
router.post('/getSalesPerSupplier', salesController.getSalesPerSupplier) //per supplier


router.get('/loadExpenses', dataController.loadExpense);
router.post('/getExpenseReport', dataController.getExpenseReport);
router.get('/loadFilters', dataController.loadFilters);
router.post('/getInventoryReport', dataController.getInventoryReport);
router.post('/getInventoryReportPerCategory', dataController.getInventoryReportPerCategory);
router.get('/loadGemsFilters', dataController.loadGemsFilters);
router.get('/getConfig', dataController.getSystemConfiguration);
router.get('/getExchangeRate', dataController.getExchangeRate);


//Gems API Calls
router.post('/getGemsInventoryReport', gemsController.getGemsInventoryReport);

// Catalog Controller API Calls
router.post('/getCatalogReport', catalogController.getCatalogReport);

//  Check Inventory Item
router.post('/getInventoryItem', inventoryController.getInventoryItem);


//  Check Inventory Item
router.post('/getClientsInfo', clientController.getClientInfo);

// 360 view api calls
router.post('/getClientStatement', clientController.getClientStatement);
router.post('/getClientSaleDetail', clientController.getClientSaleDetail);
router.post('/getClientSaleSummary', clientController.getClientSaleSummary);



// Dashboard API Calls
router.post('/dashboard/loadExpenses', dashboardController.loadExpenses);

router.post('/dashboard/loadGoldDataPurchases', dashboardController.loadGoldDataPurchases);


router.post('/dashboard/loadAdjustments', dashboardController.loadAdjustments);


router.post('/dashboard/loadCashData',
    dashboardController.loadClientReceiptVouchers,
    dashboardController.supplierVouchers,
    dashboardController.clientPaymentVouchers,
);

router.post('/dashboard/loadNetRevenue', dashboardController.loadNetRevenue);

// Repairs Screen API
router.post('/dashboard/loadRepairData',
    dashboardController.loadRepairData
);





// Sales Screen API

router.post('/dashboard/loadSalesData',
    dashboardController.loadSalesData,
    dashboardController.loadTotalReturnsData,
    dashboardController.loadTotalCost,
    dashboardController.loadGoldTurnOver
);



router.post('/dashboard/loadVisaCharges',
    dashboardController.loadVisaCharges
);


router.post('/dashboard/fillUpPLData',
    dashboardController.fillUpPLData
);











module.exports = router;
