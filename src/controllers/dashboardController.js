// Functions will be in thie file below
const {getDbObject} = require("../../helper/dbConnector");
const {executeQuery} = require("../../helper/queryExecutor");
const {Frm_Main} = require("../helper/Constants");

const loadExpenses = async (req, res, next) => {

    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        console.log(decodedString)
        const dbConfig = JSON.parse(decodedString);


        const {
            fromDate,
            toDate,
            warehouse,
            systemConfiguration,
            exchangeRates
        } = req.body;
        console.log(fromDate, "first log");
        console.log(toDate, "second log");

        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

        let sql = ``

        if (systemConfiguration.Currency_Control === "Multiply")
            sql = ` select sum(Amount_USd) as T_Supplier_Purchases_USD, Sum(Amount_LBP) as T_Supplier_Purchases_LBP ,Sum(Gold_Amount) as T_Supplier_Purchases_Gold,sum(Amount_USd) + Sum(Amount_LBP) * ${exchangeRates.LBP_Rate_Buy} from Supplier_Purchases 
                where   value_date between '${fromDate}' and '${toDate}' and delete_flag ='0'`
        else
            sql = ` select sum(Amount_USd) as T_Supplier_Purchases_USD, Sum(Amount_LBP) as T_Supplier_Purchases_LBP ,Sum(Gold_Amount) as T_Supplier_Purchases_Gold,sum(Amount_USd) + Sum(Amount_LBP) / ${exchangeRates.LBP_Rate_Buy} from Supplier_Purchases 
                where   value_date between '${fromDate}' and '${toDate}' and delete_flag ='0'`


        if (warehouse) {
            sql += ` and   warehouse='${warehouse}'  `
        }

        const result = await db.query(sql);
        const inputObject = result[0][0];


        const expensesData = inputObject

        // Get Other Expenses


        const currencyControl = systemConfiguration.Currency_Control;
        const valueDateFrom = fromDate;
        const valueDateTo = toDate;
        const deleteFlag = '0';

        if (currencyControl === "Multiply") {
            sql = `
        SELECT
            SUM(Amount_USd) AS T_Expense_USD,
            SUM(Amount_LBP) AS T_Expense_LBP,
            SUM(Amount_USd) + SUM(Amount_LBP) * ${exchangeRates.LBP_Rate_Buy} AS Total_Expenses
        FROM
            Expenses
        WHERE
            value_date BETWEEN '${valueDateFrom}' AND '${valueDateTo}' AND
            delete_flag = '${deleteFlag}'`;
        } else {
            sql = `
        SELECT
            SUM(Amount_USd) AS T_Expense_USD,
            SUM(Amount_LBP) AS T_Expense_LBP,
            SUM(Amount_USd) + SUM(Amount_LBP) / ${exchangeRates.LBP_Rate_Buy} AS Total_Expenses
        FROM
            Expenses
        WHERE
            value_date BETWEEN '${valueDateFrom}' AND '${valueDateTo}' AND
            delete_flag = '${deleteFlag}'`;
        }

        if (warehouse) {
            sql += ` AND warehouse = '${warehouse}'`;
        }

        const result2 = await db.query(sql);
        const inputObject2 = result2[0][0];


        const otherExpensesData = inputObject2


        res.status(200).json({expensesData: expensesData, otherExpensesData: otherExpensesData});


    } catch (error) {
        console.log("error", error)

        res.status(500).json({error: error});
    }

};


const loadGoldDataPurchases = async (req, res, next) => {

    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);


        const {
            fromDate,
            toDate,
            warehouse,
            systemConfiguration,
            exchangeRates
        } = req.body;


        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);


        let sql = `select Stock_Type ,sum(Weight) as [Weight], sum(Buying_Price) as [Buying Price], 
        sum(Other_Buying_Price) as [Other Buying Price],sum(Revenue)as [Revenue],
                Sum(Buying_Price_Grams)/count(ID) as [Average Buying Gram]
        FROM  Gold_Purchase_Details GPP where 1=1
        and  value_date between '${fromDate}' and '${toDate}' 
        and  gpp.delete_flag='0' `


        if (warehouse) {
            sql += ` and   warehouse='${warehouse}'  `
        }

        sql += " group by Stock_Type "

        const result = await db.query(sql);
        const inputObject = result[0];


        const goldDataPurchases = inputObject


        res.status(200).json({results: goldDataPurchases});


    } catch (error) {
        console.log("error", error)

        res.status(500).json({error: error});
    }

};


const loadAdjustments = async (req, res, next) => {

    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);


        const {
            fromDate,
            toDate,
            warehouse,
            systemConfiguration,
            exchangeRates
        } = req.body;


        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);


        let T_S_DR_Query = ` Select sum(Debit) as T_S_DR from adjustments where Adjustment_Type in ('Supplier - USD','Supplier - Money') and entry_date between '${fromDate}' and '${toDate}'`
        let T_S_CR_Query = ` Select sum(CREDIT) as T_S_CR from adjustments where Adjustment_Type in ('Supplier - USD','Supplier - Money') and entry_date between '${fromDate}' and '${toDate}'`


        let T_C_DR_Query = ` Select sum(Debit) as T_C_DR from adjustments where Adjustment_Type in ('Client - USD','Client - Money') and entry_date between '${fromDate}' and '${toDate}'`

        let T_C_CR_Query = ` Select sum(CREDIT)as T_C_CR from adjustments where Adjustment_Type in ('Client - USD','Client - Money') and entry_date between '${fromDate}' and '${toDate}'`

        // TS dr gold
        let T_S_DR_Gold_Query = ` Select sum(Debit) as T_S_DR_Gold from adjustments where Adjustment_Type='Supplier - Gold' and entry_date between '${fromDate}' and '${toDate}'`

        // ts cr gold
        let T_S_CR_Gold_Query = ` Select sum(CREDIT)as T_S_CR_Gold from adjustments where Adjustment_Type='Supplier - Gold' and entry_date between '${fromDate}' and '${toDate}'`

        // T_OA_DR
        let T_OA_DR_Query = ` Select sum(Debit) as T_OA_DR from adjustments where Adjustment_Type in ('Other Accounts - USD','Other Accounts - Money') and entry_date between '${fromDate}' and '${toDate}'`

        // T_OA_CR
        let T_OA_CR_Query = ` Select sum(CREDIT) as T_OA_CR from adjustments where Adjustment_Type in ('Other Accounts - USD','Other Accounts - Money') and entry_date between '${fromDate}' and '${toDate}'`


        const [
            T_S_DR,
            T_S_CR,
            T_C_DR,
            T_C_CR,
            T_S_DR_Gold,
            T_S_CR_Gold,
            T_OA_DR,
            T_OA_CR
        ] = await Promise.all([
            executeQuery(T_S_DR_Query, db),
            executeQuery(T_S_CR_Query, db),
            executeQuery(T_C_DR_Query, db),
            executeQuery(T_C_CR_Query, db),
            executeQuery(T_S_DR_Gold_Query, db),
            executeQuery(T_S_CR_Gold_Query, db),
            executeQuery(T_OA_DR_Query, db),
            executeQuery(T_OA_CR_Query, db)
        ]);


        const data = {
            T_S_DR: T_S_DR[0][0].T_S_DR,
            T_S_CR: T_S_CR[0][0].T_S_CR,
            T_C_DR: T_C_DR[0][0].T_C_DR,
            T_C_CR: T_C_CR[0][0].T_C_CR,
            T_S_DR_Gold: T_S_DR_Gold[0][0].T_S_DR_Gold,
            T_S_CR_Gold: T_S_CR_Gold[0][0].T_S_CR_Gold,
            T_OA_DR: T_OA_DR[0][0].T_OA_DR,
            T_OA_CR: T_OA_CR[0][0].T_OA_CR
        };

        console.log("data", data)


        res.status(200).json({results: data});


    } catch (error) {
        console.log("error", error)

        res.status(500).json({error: error});
    }

};

const loadNetRevenue = async (req, res, next) => {

    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);


        const {
            fromDate,
            toDate,
            warehouse,
            systemConfiguration,
            exchangeRates
        } = req.body;


        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

        const queryPolish = `select  sum(od.qty) As [QTY],sum(Od.TOTAL_PRICE) As [TOTAL PRICE], 
        round(SUM((od.total_price - (od.total_price * 0.01* o.discount))),2) As [TOTAL AFTER DISCOUNT]  
        from Polish_Orders O , Polish_Order_Details OD where OD.O_ID=o.O_ID 
        And o.entry_date between '${fromDate}' and '${toDate}' 
        and od.delete_flag='0' 
        Union All Select sum(od.qty)*(-1) ,sum(Od.TOTAL_PRICE)*(-1) ,
        Sum(round((od.total_price - (od.total_price * 0.01* o.discount)),2)) *(-1) 
        from  Polish_Order_Return O , Polish_Order_Return_Details OD 
        where  o.entry_date between '${fromDate}' and '${toDate}'   and o.R_ID=od.R_ID`;

        const queryRevenueSetting = `
            Select Sum(Weight_CT) as [WT CT],Sum(Loss) as [Loss],Sum(Charge) As [Setting_Price]
            ,Sum(Stone_Price) as [Stone Price], Sum(Total_Price) as [Total Price],Sum(o.qty_used) As [#Stones]
          from Setting_order_items O, Clients C
          where status='Completed'  and C.ID=O.C_ID and o.delete_flag='0'
          and O.Entry_Date_Time Between  '${fromDate}' and '${toDate}'`;

        const [
            queryPolishResult, queryRevenueSettingResult
        ] = await Promise.all([
            executeQuery(queryPolish, db),
            executeQuery(queryRevenueSetting, db)
        ]);

        console.log(queryPolishResult, "Polish");
        const data = {};

        console.log("data", data)


        res.status(200).json({results: data});



    } catch (error) {
        console.log("error", error)

        res.status(500).json({error: error});
    }


};

const loadClientReceiptVouchers = async (req, res, next) => {


    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);

        req.data = {}


        const {
            fromDate,
            toDate,
            warehouse,
            systemConfiguration
        } = req.body;

        const {
            Main_Currency_Label,
            Secondary_Currency_Label
        } = systemConfiguration


        let sql = '';

        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

        sql = `Select sum(Amount_Lbp),Sum(Amount_USD) from Client_Payment_Details where `

        if (warehouse) {
            sql += `warehouse='${warehouse}' and`
        }

        sql += ` Entry_Date between  '${fromDate}' and '${toDate}' and cancel_Flag is null  and Payment_Type='CASH'`

        let sql2 = `Select sum(Amount_Lbp),Sum(Amount_USD) from Client_Payment_Details where `
        if(warehouse){
            sql2 += ` warehouse='${warehouse}' And `
        }
        sql2 += ` Entry_Date between  '${fromDate}' And '${toDate}' And cancel_Flag is null And Payment_Type='CREDIT CARD'`
            if (!warehouse) {
        
                sql = `select Payment_Type, sum(amount_USD) as [Amount ${Main_Currency_Label}],
        sum(Amount_LBP) as [Amount ${Secondary_Currency_Label}]
        from Client_Payment_Details
        where Entry_Date between '${fromDate}' and '${toDate}'
        and cancel_Flag is null  group by Payment_Type`;
        
            } else {
        
                sql = `select Payment_Type, sum(amount_USD) as [Amount ${Main_Currency_Label}],
        sum(Amount_LBP) as [Amount ${Secondary_Currency_Label}]
        from Client_Payment_Details
        where warehouse='${warehouse}'
        and Entry_Date between '${fromDate}' and '${toDate}'
        and delete_flag='0' group by Payment_Type`;
        
            }

        // const [result1, result2] = await Promise.all([
        //     executeQuery(sql, db),
        //     executeQuery(sql2, db),
        // ])

        const queryresult = await executeQuery(sql, db);
        let responseData =  [
            {
                "Payment_Type": "Cash",
                "AmountUSD": 0,
                "Amount LBP": 0
            },
            {

                "Payment_Type": "Cheque",
                "AmountUSD": 0,
                "Amount LBP": 0
            },
            {
                "Payment_Type": "Credit",
                "AmountUSD": 0,
                "Amount LBP": 0
            }
        ]
        if (queryresult && queryresult.length > 0 && queryresult[0].length == 2) {
            responseData = [
                {
                    "Payment_Type": "Cash",
                    "AmountUSD": queryresult[0][0]['Amount USD'],
                    "Amount LBP": queryresult[0][0]['Amount LBP'],
                },
                {
    
                    "Payment_Type": "Cheque",
                    "AmountUSD": 0,
                    "Amount LBP": 0
                },
                {
                    "Payment_Type": "Credit",
                    "AmountUSD": queryresult[0][1]['Amount USD'],
                    "Amount LBP": queryresult[0][0]['Amount LBP'],
                }
            ];
        }
        

        req.data.clientReceiptVouchers = responseData; //{Cash : result1[0][0][""], credit: result2[0][0][""]};
        console.log(responseData);
        next()

    } catch (error) {
        console.log("error", error)

        res.status(500).json({error: error});
    }


}

const supplierVouchers = async (req, res, next) => {


    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);


        const {
            fromDate,
            toDate,
            warehouse,
            systemConfiguration
        } = req.body;


        const {
            Main_Currency_Label,
            Secondary_Currency_Label
        } = systemConfiguration

        console.log(fromDate, "from date");
        console.log(toDate, "To date");

        let sql = '';

        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

        // Load_Payment_Vouchers
        // T_PMT_USD_Cash
        let query1;
        query1 = `Select sum(Total_Amount) from Supplier_Payment_Details where `;
        if (warehouse) {
            query1 += `warehouse='${warehouse}' and `;
        }
        query1 += ` Entry_Date between  '${fromDate}' and '${toDate}' And cancel_Flag is null And (Payment_Type='Cash' Or Payment_Type='Gold-Cash')`;


        // T_PMT_USD_Cheques
        let query2;
        query2 = ` Select Sum(Total_Amount) from Supplier_Payment_Details where `;
        if (warehouse) {
            query2 += `warehouse='${warehouse}' and `;
        }
        query2 += ` Entry_Date between  '${fromDate}' and '${toDate}'  And (Payment_Type='Cheque' Or Payment_Type='Gold-Cheque') `

        // T_PMT_GOLD
        let query3;
        query3 = `Select Sum(Amount_Gold) from Supplier_Payment_Details where `;
        if (warehouse) {
            query3 += `  warehouse='${warehouse}'  and `;
        }
        query3 += ` Entry_Date between  '${fromDate}' and '${toDate}'  and Payment_Type='Gold-Gold'`;


        const [
            T_PMT_USD_Cash1,
            T_PMT_USD_Cheques1,
            T_PMT_GOLD1
        ] = await Promise.all([
            executeQuery(query1, db),
            executeQuery(query2, db),
            executeQuery(query3, db)
        ]);

        console.log(T_PMT_USD_Cash1, 'T_PMT_USD_Cash1');
        console.log(T_PMT_USD_Cheques1, 'T_PMT_USD_Cheques1');
        console.log(T_PMT_GOLD1, 'T_PMT_GOLD1');

        let T_PMT_USD_Cash = T_PMT_USD_Cash1[0][0][''] || 0;
        let T_PMT_USD_Cheques = T_PMT_USD_Cheques1[0][0][''] || 0;
        let T_PMT_GOLD = T_PMT_GOLD1[0][0][''] || 0;

        let query4;
        query4 = `Select sum(Total_Amount) from Expense_Payment_Details where `;
        if (warehouse) {
            query4 += ` warehouse='${warehouse}'  and `;
        }
        query4 += ` cancel_Flag is null and  Entry_Date between  '${fromDate}' and '${toDate}' and (Payment_Type='Cash' or Payment_Type='Gold-Cash')`;

        let query5;
        query5 = `Select Sum(Total_Amount) from Expense_Payment_Details where `;
        if (warehouse) {
            query5 += `warehouse='${warehouse}'  and `;
        }
        query5 += ` Entry_Date between  '${fromDate}' and '${toDate}'  and (Payment_Type='Cheque' or Payment_Type='Gold-Cheque')`;

        const [
            T_PMT_USD_Cash2,
            T_PMT_USD_Cheques2,
        ] = await Promise.all([
            executeQuery(query4, db),
            executeQuery(query5, db),
        ]);

        console.log(T_PMT_USD_Cash2, 'T_PMT_USD_Cash2');
        console.log(T_PMT_USD_Cheques2, 'T_PMT_USD_Cheques2');

        if (T_PMT_USD_Cash2[0][0]['']) {
            T_PMT_USD_Cash = T_PMT_USD_Cash + T_PMT_USD_Cash2[0][0][''];
        }
        console.log(T_PMT_USD_Cheques, "T_PMT_USD_Cheques checking");
        if (T_PMT_USD_Cheques2[0][0]['']) {
            T_PMT_USD_Cheques = T_PMT_USD_Cheques + T_PMT_USD_Cheques2[0][0][''];
        }

        const data = [
            {
                "Payment_Type": "Cash",
                "AmountUSD": T_PMT_USD_Cash,
            },
            {

                "Payment_Type": "Cheque",
                "AmountUSD": T_PMT_USD_Cheques
            },
            {
                "Payment_Type": "Gold_995",
                "AmountUSD": T_PMT_GOLD
            }
        ];


        req.data.supplierVouchers = data

        next()


        // res.status(200).json({ results: data });


    } catch (error) {
        console.log("error", error)

        res.status(500).json({error: error});
    }


}

const clientPaymentVouchers = async (req, res, next) => {


    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);


        const {
            fromDate,
            toDate,
            warehouse,
            systemConfiguration,
            exchangeRates
        } = req.body;

        const {
            Main_Currency_Label,
            Secondary_Currency_Label
        } = systemConfiguration

        let sql = '';

        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

        sql = `select Payment_Type,sum(amount_USD) as [Amount ${Main_Currency_Label}], 
                Sum(Amount_LBP) as [Amount ${Secondary_Currency_Label}] 
                from Client_PV_Details where `

        if (warehouse) {
            sql += `warehouse='${warehouse}' and `
        }

        sql += `Entry_Date between '${fromDate}' and '${toDate}' and delete_flag='0' group by Payment_Type `

        // if (!warehouse) {
        //     sql = `SELECT Payment_Type, SUM(amount_USD) as [Amount ${Main_Currency_Label}],
        //     SUM(Amount_LBP) as [Amount ${Secondary_Currency_Label}]
        //     FROM Client_PV_Details
        //     WHERE value_date BETWEEN '${fromDate}' AND '${toDate}' AND delete_flag='0'
        //     GROUP BY Payment_Type`;
        //
        // } else {
        //
        //     sql = `SELECT Payment_Type, SUM(amount_USD) as [Amount ${Main_Currency_Label}],
        //     SUM(Amount_LBP) as [Amount ${Secondary_Currency_Label}]
        //     FROM Client_PV_Details
        //     WHERE warehouse='${warehouse}' AND value_date BETWEEN '${fromDate}' AND '${toDate}' AND delete_flag='0'
        //     GROUP BY Payment_Type`;
        // }


        const result = await executeQuery(sql, db);

        console.log("result", result)


        req.data.clientPaymentVouchers = result[0]


        res.status(200).json({results: req.data});
    } catch (error) {
        console.log("error", error)

        res.status(500).json({error: error});
    }


}


const loadSalesData = async (req, res, next) => {

    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);

        req.data = {}

        const {
            fromDate,
            toDate,
            warehouse,
            systemConfiguration,
            exchangeRates
        } = req.body;


        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);


        let query1 = `SELECT SUM(ROUND((od.final_price - (od.final_price * o.discount * 0.01)), 2)) as T_Sales_Gross_Sales,
            sum(round((((od.final_price)* 0.01 * o.discount )+ (od.total_price-od.final_price) ),2)) As [DISCOUNTED AMOUNT],
            SUM(CASE od.Stock_Type
                WHEN '18K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / 995)
                WHEN '14K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / 995)
                WHEN '21K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / 995)
                WHEN '22K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / 995)
                WHEN '24K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / 995)
                ELSE 0
            END)
            ,sum(cast(Od.Gold_Ounce As int))/count(Od.ID) as  T_Average_Ounce
            from Order_Main O, Order_Details OD,Clients C, Inventory S 
            where  S.id = od.Stock_Id And C.ID=O.C_ID And O.I_ID <>0
            And  OD.Entry_Date=O.O_Date And od.delete_flag='0' And od.Inventory_Type <>'Stones' 
            And  Od.Entry_Date between '${fromDate}' And '${toDate}' `;

        if (warehouse) {
            query1 += ` AND od.warehouse='${warehouse}'`;
        }


        let query2 = `Select sum(round((od.final_price -(od.final_price *o.discount *0.01)),2))  as T_Sales_Gross_Sales,
        sum(round((((od.final_price)* 0.01 * o.discount )+ (od.total_price-od.final_price) ),2)) As [DISCOUNTED AMOUNT]
        from Order_Main O, Order_Details OD,Clients C, Stones_Inventory S 
        where  S.id = od.Stock_Id And C.ID=O.C_ID And O.I_ID <>0
        And  OD.Entry_Date=O.O_Date And od.delete_flag='0' And od.Inventory_Type ='Stones' 
        And  Od.Entry_Date between '${fromDate}' AND '${toDate}'`

        if (warehouse) {
            query2 += ` AND od.warehouse='${warehouse}'`;
        }


        let query3 = `Select sum(round((od.final_price -(od.final_price *o.discount *0.01)),2))  as T_Sales_Gross_Sales,
        sum(round((((od.final_price)* 0.01 * o.discount )+ (od.total_price-od.final_price) ),2)) As [DISCOUNTED AMOUNT]
        from Order_Main O, Order_Details OD,Clients C 
        where   C.ID=O.C_ID And O.I_ID <>0
        And  OD.Entry_Date=O.O_Date And od.delete_flag='0' And od.Inventory_Type ='Service' 
        And  Od.Entry_Date between '${fromDate}' and '${toDate}'`

        if (warehouse) {
            query3 += ` AND od.warehouse='${warehouse}'`;
        }


        const [
            query1_result,
            query2_result,
            query3_result
        ] = await Promise.all([
            executeQuery(query1, db),
            executeQuery(query2, db),
            executeQuery(query3, db)
        ]);


        const data1 = query1_result[0][0]
        const data2 = query2_result[0][0]
        const data3 = query3_result[0][0]


        let T_Sales_Gross_Sales = data1?.T_Sales_Gross_Sales || 0;
        let T_Sales_Discounts = data1['DISCOUNTED AMOUNT'] || 0;
        let T_Average_Ounce = data1?.T_Average_Ounce || 0;

        T_Sales_Gross_Sales = T_Sales_Gross_Sales + data2?.T_Sales_Gross_Sales || 0;
        T_Sales_Discounts = T_Sales_Discounts +  data2['DISCOUNTED AMOUNT'] || 0;

        T_Sales_Gross_Sales = T_Sales_Gross_Sales + data3?.T_Sales_Gross_Sales || 0;
        T_Sales_Discounts = T_Sales_Discounts + data3['DISCOUNTED AMOUNT'] || 0;

        req.data = {
            ...req.data,
            totalGrossSales: T_Sales_Gross_Sales,
            tAverageOunce: T_Average_Ounce,
            totalSalesDiscount: T_Sales_Discounts
        }
        next();
    } catch (error) {
        console.log("error", error)
        res.status(500).json({error: error});
    }
};


const loadTotalReturnsData = async (req, res, next) => {

    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);


        const {
            fromDate,
            toDate,
            warehouse
        } = req.body;


        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);


        let query1 = `SELECT SUM(ord.final_price) as T_Total_Returns,
            SUM(CASE od.Stock_Type
                WHEN '18K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / 995)
                WHEN '14K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / 995)
                WHEN '21K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / 995)
                WHEN '22K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / 995)
                WHEN '24K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / 995)
                ELSE 0
            END) as Gold995
            FROM Order_Main O, Order_Details OD, Order_return_details ord, Clients C, Order_Return Orr, Inventory I
            WHERE ord.delete_flag='0'
            AND I.ID = od.Stock_ID
            AND od.Inventory_type <> 'Stones'
            AND orr.Invoice_number = O.I_ID
            AND ord.Entry_Date = orr.Entry_Date
            AND orr.return_number = ord.return_number
            AND C.ID = O.C_ID
            AND ord.OD_ID = od.ID
            AND ord.Delete_Flag = '0'
            AND OD.Entry_Date = O.O_Date
            AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
            AND od.delete_Flag = '0'`;


        if (warehouse) {
            query1 += ` AND od.warehouse='${warehouse}'`;
        }


        let query2 = `SELECT SUM(ord.final_price) as T_Total_Returns
            FROM Order_Main O, Order_Details OD, Order_return_details ord, Clients C, Order_Return Orr, Stones_Inventory I
            WHERE ord.delete_flag = '0'
            AND I.ID = od.Stock_ID
            AND orr.return_number = ord.return_number
            AND orr.Invoice_number = O.I_ID
            AND ord.Entry_Date = orr.Entry_Date
            AND C.ID = O.C_ID
            AND ord.OD_ID = od.ID
            AND ord.Delete_Flag = '0'
            AND OD.Entry_Date = O.O_Date
            AND Inventory_type = 'Stones'
            AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
            AND od.delete_Flag = '0'`;


        if (warehouse) {
            query2 += ` AND ord.warehouse='${warehouse}'`;
        }


        let query3 = `select sum(ord.final_price) as T_Total_Returns
                from Order_Main O, Order_Details OD,ORder_return_details ord,Clients C, Order_Return Orr 
            where ord.delete_flag='0' and  orr.return_number =ord.return_number  and orr.Invoice_number=O.I_ID   and ord.Entry_Date=orr.Entry_Date 
and C.ID=O.C_ID and ord.OD_ID=od.ID and ord.Delete_Flag='0' and  OD.Entry_Date=O.O_Date and Inventory_type='Service'
        and Orr.Entry_Date between '${fromDate}' and '${toDate}' and od.delete_Flag='0'`


        if (warehouse) {
            query3 += ` AND ord.warehouse='${warehouse}'`;
        }


        const [
            query1_result,
            query2_result,
            query3_result
        ] = await Promise.all([
            executeQuery(query1, db),
            executeQuery(query2, db),
            executeQuery(query3, db)
        ]);


        const data1 = query1_result[0][0]
        const data2 = query2_result[0][0]
        const data3 = query3_result[0][0]


        // Sum total Returns
        const totalReturns = (data1.T_Total_Returns ? data1.T_Total_Returns : 0) + (data2.T_Total_Returns ? data2.T_Total_Returns : 0) +
            (data3.T_Total_Returns ? data3.T_Total_Returns : 0)


        req.data = {
            ...req.data,
            totalReturns: totalReturns,
            // Gold995: Gold995
        }


        // Sales After return
        const totalSalesAfterReturn = (req.data.totalGrossSales - req.data.totalReturns)


        req.data = {
            ...req.data,
            totalSalesAfterReturn: totalSalesAfterReturn
        }


        next()


        // res.status(200).json({ result: req.data });


    } catch (error) {
        console.log("error", error)

        res.status(500).json({error: error});
    }

};


const loadTotalCost = async (req, res, next) => {

    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);


        const {
            fromDate,
            toDate,
            warehouse
        } = req.body;


        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);


        let query1 = `SELECT SUM(CASE WHEN od.item_type = 'Piece' THEN 
            (od.Cost_price * od.qty) 
                ELSE od.cost_price
            END) as cost
            FROM Order_Main O, Order_Details OD, Clients C, Inventory I
            WHERE I.ID = od.Stock_ID
            AND C.ID = O.C_ID
            AND OD.Entry_Date = O.O_Date
            AND od.Inventory_Type <> 'Stones'
            AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
            AND od.delete_Flag = '0'
            AND O.I_ID <> 0`;

        if (warehouse) {
            query1 += ` AND od.warehouse='${warehouse}'`;
        }


        query1 += ` Union all select sum(od.Cost_price*od.qty) as cost
        from Order_Main O, Order_Details OD,Clients C
        where C.ID=O.C_ID 
        and OD.Entry_Date=O.O_Date   and od.Inventory_Type = 'Service'
        and Od.Entry_Date between '${fromDate}' and '${toDate}'  
        and od.delete_Flag='0' and O.I_ID <> 0  `

        if (warehouse) {
            query1 += ` AND od.warehouse='${warehouse}' `;
        }


        query1 += ` UNION ALL SELECT SUM(od.cost_price) as cost
         FROM Order_Main O, Order_Details OD, Clients C, Stones_Inventory I
         WHERE I.ID = od.Stock_ID
         AND C.ID = O.C_ID
         AND OD.Entry_Date = O.O_Date
         AND od.Inventory_Type = 'Stones'
         AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
         AND od.delete_Flag = '0'
         AND O.I_ID <> 0 `;

        if (warehouse) {
            query1 += ` AND od.warehouse='${warehouse}'`;
        }


        // 2nd Query

        let query2 = `SELECT SUM(ord.Total_Cost * ord.qty) as ss1
           FROM Order_Main O, Order_Details OD, Order_return_details ord, Clients C, Order_Return Orr, Inventory I
           WHERE I.ID = od.Stock_ID
           AND od.Inventory_Type <> 'Stones'
           AND orr.return_number <> 0
           AND orr.return_number = ord.return_number
           AND C.ID = O.C_ID
           AND ord.OD_ID = od.ID
           AND ord.Delete_Flag = '0'
           AND OD.Entry_Date = O.O_Date
           AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
           AND od.delete_Flag = '0'
           AND O.I_ID <> 0`;

        if (warehouse) {
            query2 += ` AND ord.warehouse = '${warehouse}'`;
        }

        query2 += ` UNION ALL SELECT SUM(ord.Total_Cost * ord.qty) as ss1
         FROM Order_Main O, Order_Details OD, Order_return_details ord, Clients C, Order_Return Orr
         WHERE od.Inventory_Type = 'Service'
         AND orr.return_number <> 0
         AND orr.return_number = ord.return_number
         AND C.ID = O.C_ID
         AND ord.OD_ID = od.ID
         AND ord.Delete_Flag = '0'
         AND OD.Entry_Date = O.O_Date
         AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
         AND od.delete_Flag = '0'
         AND O.I_ID <> 0`;

        if (warehouse) {
            query2 += ` AND ord.warehouse = '${warehouse}'`;
        }


        //3rd Query


        let query3 = `SELECT SUM(ord.Total_Cost * ord.qty) as ss12
           FROM Order_Main O, Order_Details OD, Order_return_details ord, Clients C, Order_Return Orr, Stones_Inventory I
           WHERE I.ID = od.Stock_ID
           AND od.Inventory_Type = 'Stones'
           AND orr.return_number = ord.return_number
           AND C.ID = O.C_ID
           AND ord.OD_ID = od.ID
           AND ord.Delete_Flag = '0'
           AND OD.Entry_Date = O.O_Date
           AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
           AND od.delete_Flag = '0'
           AND O.I_ID <> 0`;

        if (warehouse) {
            query3 += ` AND ord.warehouse = '${warehouse}'`;
        }


        const [
            query1_result,
            query2_result,
            query3_result
        ] = await Promise.all([
            executeQuery(query1, db),
            executeQuery(query2, db),
            executeQuery(query3, db)
        ]);


        console.log("Query 1 result", query1_result);
        console.log("Query 2 result", query2_result);
        console.log("Query 3 result", query3_result);

        let ss1 = query2_result[0][0].ss1 || 0
        let SS2 = query2_result[0][1].ss1 || 0

        let ss12 = query3_result[0][0].ss12 || 0;

        const cost1 = query1_result[0][0].cost || 0
        const cost2 = query1_result[0][1].cost || 0
        const cost3 = query1_result[0][2].cost || 0
        // const data2 = query2_result[0][0]
        // const data3 = query3_result[0][0]


        let totalCost = (cost1 ? cost1 : 0) + (cost2 ? cost2 : 0) + (cost3 ? cost3 : 0)

        totalCost = totalCost - ss1 - SS2 - ss12


        let T_Revenues = req.data.totalSalesAfterReturn - totalCost

        let T_Revenue_Percentage = (T_Revenues / req.data.totalSalesAfterReturn) * 100

        req.data = {
            ...req.data,
            totalCost: totalCost,
            T_Revenues: T_Revenues,
            T_Revenue_Percentage: T_Revenue_Percentage
        }

        next()

        // res.status(200).json({ result: req.data });


    } catch (error) {
        console.log("error", error)

        res.status(500).json({error: error});
    }

};


const loadGoldTurnOver = async (req, res, next) => {

    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);
        console.log(dbConfig, "Db config");

        const {
            fromDate,
            toDate,
            warehouse
        } = req.body;


        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);


        let query1 = '';

        // if (!warehouse) {

        query1 = `select  sum(case od.Stock_Type when '18K' then 
            (od.Weight_Gold* ${Frm_Main.Stock_Type_18K_Value}/995) when 
            '14K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_14K_Value}/995) when '21K' then 
            (od.Weight_Gold* ${Frm_Main.Stock_Type_21K_Value}/995) when '22K' then 
            (od.Weight_Gold* ${Frm_Main.Stock_Type_22K_Value}/995) when '24K' then 
            (od.Weight_Gold* ${Frm_Main.Stock_Type_24K_Value}/995) Else '0' End )
            from Order_Main O, Order_Details OD,Clients C , Inventory I where  I.ID= od.Stock_ID And  
             C.ID=O.C_ID And  OD.Entry_Date=O.O_Date `
        if(warehouse){
            query1 += ` And od.warehouse='${warehouse}'`
        }
        query1 += ` and Od.Entry_Date between '${fromDate}' and 
             '${toDate}'  and od.delete_Flag='0' `

        //      query1 = `SELECT SUM(CASE od.Stock_Type
        //       WHEN '18K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / 995)
        //       WHEN '14K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / 995)
        //       WHEN '21K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / 995)
        //       WHEN '22K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / 995)
        //       WHEN '24K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / 995)
        //       ELSE 0
        //     END) AS Total
        // FROM Order_Main O, Order_Details OD, Clients C, Inventory I
        // WHERE I.ID = od.Stock_ID
        //   AND C.ID = O.C_ID
        //   AND OD.Entry_Date = O.O_Date
        //   AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
        //   AND od.delete_Flag = '0'`;
        //  } else {
        //      query1 = `SELECT SUM(CASE od.Stock_Type
        //       WHEN '18K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / 995)
        //       WHEN '14K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / 995)
        //       WHEN '21K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / 995)
        //       WHEN '22K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / 995)
        //       WHEN '24K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / 995)
        //       ELSE 0
        //     END) AS Total
        // FROM Order_Main O, Order_Details OD, Clients C, Inventory I
        // WHERE I.ID = od.Stock_ID
        //   AND C.ID = O.C_ID
        //   AND OD.Entry_Date = O.O_Date
        //   AND od.warehouse = '${warehouse}'
        //   AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
        //   AND od.delete_Flag = '0'`;
        //  }


        let query2;
       //
       //  if (!warehouse) {
       //      query2 = `SELECT SUM(CASE od.Stock_Type
       //       WHEN '18K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / 995)
       //       WHEN '14K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / 995)
       //       WHEN '21K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / 995)
       //       WHEN '22K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / 995)
       //       WHEN '24K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / 995)
       //       ELSE 0
       //     END) * (-1) AS Total
       // FROM Order_Main O, Order_Details OD, Order_Return_Details ord, Clients C, Order_Return Orr, Inventory I
       // WHERE I.ID = od.Stock_ID
       //   AND ord.delete_Flag = '0'
       //   AND orr.return_number = ord.return_number
       //   AND C.ID = O.C_ID
       //   AND ord.OD_ID = od.ID
       //   AND ord.Delete_Flag = '0'
       //   AND OD.Entry_Date = O.O_Date
       //   AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
       //   AND od.delete_Flag = '0'`;
       //  } else {
            query2 = `SELECT SUM(CASE od.Stock_Type
             WHEN '18K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / 995)
             WHEN '14K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / 995)
             WHEN '21K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / 995)
             WHEN '22K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / 995)
             WHEN '24K' THEN (od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / 995)
             ELSE 0
           END) * (-1)
       FROM Order_Main O, Order_Details OD, Order_Return_Details ord, Clients C, Order_Return Orr, Inventory I WHERE `
        if(warehouse){
            query2 += ` orr.warehouse = '${warehouse}' AND `
        }
        query2 += `
          I.ID = od.Stock_ID
         AND ord.delete_Flag = '0'
         AND orr.return_number = ord.return_number
         AND C.ID = O.C_ID
         AND ord.OD_ID = od.ID
         AND ord.Delete_Flag = '0'
         AND OD.Entry_Date = O.O_Date
         AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
         AND od.delete_Flag = '0' `

        const [
            query1_result,
            query2_result
        ] = await Promise.all([
            executeQuery(query1, db),
            executeQuery(query2, db),
        ]);

        console.log(query1_result, "query1 ka result");
        console.log(query2_result, "query2 ka result");

        const Gold995_result1 = query1_result[0][0][''] ||  0;
        const Gold995_result2 = query2_result[0][0][''] ||  0;
        // const Gold995_result2 = query2_result[0][0].Total ? query2_result[0][0].Total : 0


        console.log("totalCostResults2", Gold995_result1)
        // console.log("totalCostResults3", Gold995_result2)

        // let totalGold995Turnover = Gold995_result1 + Gold995_result2
        let totalGold995Turnover = Gold995_result1 + Gold995_result2;


        let totalGold18K = totalGold995Turnover * 995 / 750

        req.data = {
            ...req.data,
            totalGold995Turnover,
            totalGold18K
        }


        res.status(200).json({result: req.data});


    } catch (error) {
        console.log("error", error)

        res.status(500).json({error: error});
    }

};


const loadRepairData = async (req, res, next) => {

    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);


        const {
            fromDate,
            toDate,
        } = req.body;


        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

        let sql = ``


        sql += `select  sum(Total_Selling_Price) as [selling],sum(Total_Cost_Price) as [Cost Price],sum(Total_Selling_Price-Total_Cost_Price) as [Revenue], Type 
        from Product P where p.Entry_Date between '${fromDate}' and '${toDate}' and status ='Finished' and  p.delete_flag='0' Group by Type`


        const result = await db.query(sql);
        const resultsArray = result[0];


        res.status(200).json({result: resultsArray});


    } catch (error) {
        console.log("error", error)

        res.status(500).json({error: error});
    }

};


const loadVisaCharges = async (req, res, next) => {

    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);


        const {
            fromDate,
            toDate,
            warehouse
        } = req.body;


        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

        let sql = ``

        if (!warehouse) {
            sql = `SELECT SUM(Total_Amount - Amount_After_Card_Rate) AS Total
                 FROM Client_Payment_Details SP, Clients S
                 WHERE S.id = SP.C_ID
                   AND Payment_Type = 'CREDIT CARD'
                   AND entry_date BETWEEN '${fromDate}' AND '${toDate}'
                   AND SP.delete_Flag = '0'`;
        } else {
            sql = `SELECT SUM(Total_Amount - Amount_After_Card_Rate) AS Total
                 FROM Client_Payment_Details SP, Clients S
                 WHERE sp.warehouse = '${warehouse}'
                   AND S.id = SP.C_ID
                   AND Payment_Type = 'CREDIT CARD'
                   AND entry_date BETWEEN '${fromDate}' AND '${toDate}'
                   AND SP.delete_Flag = '0'`;
        }

        // Now 'sql' contains the SQL query based on the provided conditions.


        const result = await db.query(sql);
        const resultsArray = result[0][0];


        res.status(200).json({result: resultsArray});


    } catch (error) {
        console.log("error", error)

        res.status(500).json({error: error});
    }
}


const fillUpPLData = async (req, res, next) => {

    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);


        const {
            fromDate,
            toDate,
            warehouse,
            exchangeRates
        } = req.body;


        console.log(exchangeRates);


        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);


        let query1 = `SELECT SUM(T_Equivalent_Gold_18K * Qty) AS Total1, SUM(T_Total_Cost * Qty) AS Total2
FROM Inventory I
WHERE delete_flag = '0'
  AND Inventory_Type IN ('Gold PO', 'Diamond PO', 'Production')`;

        if (warehouse) {
            query1 += ` AND warehouse = '${warehouse}'`;
        }


        query1 += ` Union All  `
        query1 += ` Select Sum( case G_Stock_Type when  '18k' then G_Weight_Gold*qty when '8K' then G_Weight_Gold*qty*333/750 when '10K' then G_Weight_Gold*qty*417/750 when '16K' then G_Weight_Gold*qty*667/750 when '17K' then G_Weight_Gold*qty*708/750 when '9K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_9K_Value} /750 when '14K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_14K_Value}/750  when '21K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_21K_Value} /750 when '22K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_22K_Value} /750 when '24K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_24K_Value}/750 Else 0 END )
                ,sum((G_Labor_Cost_Price*G_Weight_Gold*qty + G_Labor_Cost_Fixed*Qty)+ (case G_Stock_Type when  '18k' then G_Weight_Gold*qty when '9K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_9K_Value} /750 when '8K' then G_Weight_Gold*qty*333/750 when '10K' then G_Weight_Gold*qty*417/750 when '16K' then G_Weight_Gold*qty*667/750 when '17K' then G_Weight_Gold*qty*708/750 when '14K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_14K_Value}/750  when '21K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_21K_Value}/750 when '22K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_22K_Value}/750 when '24K' then G_Weight_Gold*qty* ${Frm_Main.Stock_Type_24K_Value}/750 Else 0 END)* ( ${exchangeRates.Gold_Buying_18K_Real}) + (case G_Stock_Type when  'Silver' then G_Weight_Gold*qty Else 0 End) * (${exchangeRates.Silver_925_Buying}))
        From Inventory I Where delete_flag='0'
                       And Inventory_Type in ('Purchase Order') and G_Item_Type = 'Piece' `


        if (warehouse) {
            query1 += ` AND warehouse = '${warehouse}'`;
        }


        query1 += `  union all select sum (case G_Stock_Type when  '18k' then G_Weight_Gold when '9K' then G_Weight_Gold* ${Frm_Main.Stock_Type_9K_Value}/750 when '8K' then G_Weight_Gold*333/750 when '10K' then G_Weight_Gold*417/750 when '16K' then G_Weight_Gold*667/750 when '17K' then G_Weight_Gold*708/750 when '14K' then G_Weight_Gold* ${Frm_Main.Stock_Type_14K_Value} /750  when '21K' then G_Weight_Gold* ${Frm_Main.Stock_Type_21K_Value} /750 when '22K' then G_Weight_Gold* ${Frm_Main.Stock_Type_22K_Value}/750 when '24K' then G_Weight_Gold* ${Frm_Main.Stock_Type_24K_Value}/750 Else 0 END )
        ,Sum((G_Labor_Cost_Price*G_Weight_Gold + G_Labor_Cost_Fixed*Qty)+ (case G_Stock_Type when  '18k' then G_Weight_Gold when '9K' then G_Weight_Gold* ${Frm_Main.Stock_Type_9K_Value}/750 when '14K' then G_Weight_Gold* ${Frm_Main.Stock_Type_14K_Value}/750 when '8K' then G_Weight_Gold*qty*333/750 when '10K' then G_Weight_Gold*417/750 when '16K' then G_Weight_Gold*667/750 when '17K' then G_Weight_Gold*708/750  when '21K' then G_Weight_Gold* ${Frm_Main.Stock_Type_21K_Value}/750 when '22K' then G_Weight_Gold* ${Frm_Main.Stock_Type_22K_Value}/750 when '24K' then G_Weight_Gold* ${Frm_Main.Stock_Type_24K_Value}/750 Else 0 END)* (${exchangeRates.Gold_Buying_18K_Real}) + (case G_Stock_Type when  'Silver' then G_Weight_Gold Else 0 End) * (${exchangeRates.Silver_925_Buying}))
            From Inventory I Where delete_flag='0'
                   And Inventory_Type in ('Purchase Order') and G_Item_Type = 'Bulk' `


        if (warehouse) {
            query1 += ` AND warehouse = '${warehouse}'`;
        }


        const clientPendingBalanceQuery = `Select Sum(account_balance) as PendingBalanceSum from Clients where Delete_Flag='0'`
        const supplierBalanceMoneyGoldQuery = `Select Sum(account_balance) as L_PL_SUPPLIERS_PENDING_BALANCES_MONEY,Sum(Account_Balance_Gold) as L_PL_SUPPLIERS_PENDING_BALANCES_GOLD from Suppliers where Delete_Flag='0'`


        const expenseAccountBalanceQuery = "Select Sum(account_balance) as L_PL_EXPENSE_ACCOUNTS_PENDING_BALANCES from Other_Accounts where Delete_Flag='0'"


        const [
            query1_result,
            query2_result,
            query3_result,
            query4_result
        ] = await Promise.all([
            executeQuery(query1, db),
            executeQuery(clientPendingBalanceQuery, db),
            executeQuery(supplierBalanceMoneyGoldQuery, db),
            executeQuery(expenseAccountBalanceQuery, db),
        ]);

        console.log("query 4 results", query4_result)


        let L_PL_GOLD_IN_STOCK;
        let L_PL_STOCK_VALUE = 0;

        let L_PL_CLIENTS_PENDING_BALANCE = query2_result[0][0].PendingBalanceSum ? query2_result[0][0].PendingBalanceSum : 0;


        let L_PL_SUPPLIERS_PENDING_BALANCES_MONEY = query3_result[0][0].L_PL_SUPPLIERS_PENDING_BALANCES_MONEY ? query3_result[0][0].L_PL_SUPPLIERS_PENDING_BALANCES_MONEY : 0
        let L_PL_SUPPLIERS_PENDING_BALANCES_GOLD = query3_result[0][0].L_PL_SUPPLIERS_PENDING_BALANCES_GOLD ? query3_result[0][0].L_PL_SUPPLIERS_PENDING_BALANCES_GOLD : 0


        let L_PL_EXPENSE_ACCOUNTS_PENDING_BALANCES = query4_result[0][0].L_PL_EXPENSE_ACCOUNTS_PENDING_BALANCES ? query4_result[0][0].L_PL_EXPENSE_ACCOUNTS_PENDING_BALANCES : 0


        let goldWeightResults = query1_result[0]
        let goldWeightSummation = 0


        if (goldWeightResults) {

            console.log("gold", goldWeightResults)

            goldWeightResults.forEach((item, index) => {

                goldWeightSummation += item.Total1
                L_PL_STOCK_VALUE += item.Total2

            })

            console.log("goldWeightSummation", goldWeightSummation)


        }

        L_PL_GOLD_IN_STOCK = goldWeightSummation * 995 / (Frm_Main.Main_Gold_Fund_Type)


        res.status(200).json({
            result: {
                L_PL_GOLD_IN_STOCK,
                L_PL_STOCK_VALUE,
                L_PL_CLIENTS_PENDING_BALANCE,
                L_PL_SUPPLIERS_PENDING_BALANCES_MONEY,
                L_PL_SUPPLIERS_PENDING_BALANCES_GOLD,
                L_PL_EXPENSE_ACCOUNTS_PENDING_BALANCES
            }

        });


    } catch (error) {
        console.log("error", error)

        res.status(500).json({error: error});
    }

};


module.exports = {
    loadExpenses,
    loadGoldDataPurchases,
    loadAdjustments,
    loadClientReceiptVouchers,
    supplierVouchers,
    clientPaymentVouchers,
    loadSalesData,
    loadTotalReturnsData,
    loadRepairData,
    loadTotalCost,
    loadGoldTurnOver,
    loadVisaCharges,
    fillUpPLData,
    loadNetRevenue
}
