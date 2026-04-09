const {getDbObject} = require("../../helper/dbConnector");
const jwt = require("jsonwebtoken");
const config = require("../config");
const {
    readInventory1, readSales1, readSales1Union, Frm_Main,
} = require("../helper/Constants");
const moment = require("moment");

const getSalesReport = async (req, res) => {
    try {
        const base64String = req.header("Information");
        console.log(base64String, "String from header");
        // console.log(token)
        const decodedString = Buffer.from(base64String, "base64").toString("utf-8");

        const dbConfig = JSON.parse(decodedString);

        const flatArray = [];
        let T_Total_Sales = 0;
        let T_Total_Costs = 0;
        let T_Total_Qty = 0;
        let T_TOTAL_SALES_AFTER_RETURNS = 0;
        let T_Total_Tax = 0;
        let T_Total_Gold = 0;
        let T_TOTAL_SILVER = 0;
        let T_TOTAL_PLATINUM = 0;
        let T_Total_Revenue = 0;
        let T_Total_Revenue_Percentage = 0;

        const {
            Warehouse,
            Collection,
            External_Ref_Number,
            barcode,
            Inventory_Type,
            exludeOthers,
            Model,
            allDates,
            fromDate,
            toDate,
            CT_ID,
            S_ID,
            Source,
            quantity,
            quantityLessThan,
            description,
            currency,
            withImagesFlag,
            openOrdersFlag,
            T_Invoice_Number,
        } = req.body;

        console.log("reqbody", req.body);

        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

        let sql = ``;

        if (Inventory_Type === "services") {
            console.log('services');
            sql = `Select  Od.Barcode,C.Name,o.I_ID As [Inv/Ret#],O.O_Date As [Date],o.O_ID As [Order#],
            'SERVICE' As [Category] ,Od.Description,Price,
            od.Qty,od.qty_R, od.Total_Price, od.Item_Discount, od.Final_Price,
            ((Price  * qty_R) - (Price*Qty_R)*0.01*(item_discount)) As [Final Price After Return],
            '0' As [Equiv Weight],
            od.Cost_price*od.qty As [Cost] ,
            Weight_Diamond_A,Weight_OS,Stock_Type,od.Inventory_Type,od.Invoice_Text,od.Weight_Silver,od.Weight_Platinum,
            '0' As [Weight 18K],
            o.Counter,o.Employee,'' As [Collection],od.Vat_Percentage,od.Vat_Amount,'' As [Model]`;
            if (withImagesFlag) {
                sql += `,
            CAST(0x424d42000000000000003e0000002800000001000000010000000100010000000000040000000000000000000000000000000000000000000000ffffff008000000000 As varbinary(max)) As [Image]`
            }
            sql += `,O.Source, od.Warehouse from Order_Main O, Order_Details OD,Clients C where   C.ID=O.C_ID 
            And  OD.Entry_Date=O.O_Date And O.O_ID = OD.O_ID And od.Inventory_Type = 'Service'
            And Od.Entry_Date between '${fromDate}' And '${toDate}'  
            And od.delete_Flag='0' `;

            if (description) {
                sql += `And  od.description Like '%${description}%' `;
            }
            if (Warehouse) {
                sql += `And od.Warehouse='${Warehouse}' `;
            }
            if (Source) {
                sql += `And o.Source='${Source}' `;
            }
            if (T_Invoice_Number) {
                sql += ` And o.I_ID = '${T_Invoice_Number}' `
            }
            if (openOrdersFlag) {
                sql += `And O.I_ID <>'0' `;
            }

            sql += ` UNION ALL Select  Od.Barcode,C.Name,ord.Return_Number,Orr.Entry_Date As [Date],
            o.O_ID As [Order#],'SERVICE' As [Category],
            'Returned- '+ od.Description,ord.Price*(-1) , ord.qty*(-1),ord.qty*(-1), ord.Price*(-1)* ord.qty, 
            ord.Item_Discount,
            ord.Final_Price*(-1),ord.Final_Price*(-1), '0' As [Equiv Weight] ,
            ord.total_Cost*(-1),Weight_Diamond_A,Weight_OS,od.Stock_Type,od.Inventory_Type,od.Invoice_Text,
            od.Weight_Silver,od.Weight_Platinum,
            '0' As [Weight18k] ,
            o.Counter,o.Employee  ,'' ,ord.Vat_Percentage,ord.Vat_Amount  *(-1),'' `;

            if (withImagesFlag) {
                sql += `,
            CAST(0x424d42000000000000003e0000002800000001000000010000000100010000000000040000000000000000000000000000000000000000000000ffffff008000000000 As varbinary(max)) As [Image]`
            }

            sql += ` ,O.Source, ord.Warehouse from Order_Main O, Order_Details OD,ORder_return_details ord,Clients C, Order_Return Orr  where   
            ord.delete_Flag='0' And  orr.return_number =ord.return_number And C.ID=O.C_ID And ord.OD_ID=od.ID 
            And ord.Delete_Flag='0' And  OD.Entry_Date=O.O_Date And O.O_ID = OD.O_ID  And od.Inventory_Type = 'Service'
            And Orr.Entry_Date between '${fromDate}' And '${toDate}'
            And od.delete_Flag='0' `;

            if (barcode) {
                sql += `And od.barcode = '${barcode}'`;
            }
            if (Source) {
                sql += `And o.Source='${Source}' `;
            }
            if (T_Invoice_Number) {
                sql += `And ord.Return_Number = '${T_Invoice_Number}' `;
            }
            if (description) {
                sql += `And  od.description Like '%${description}%' `;
            }
            if (Warehouse) {
                sql += `And ord.Warehouse='${Warehouse}' `;
            }
            if (openOrdersFlag) {
                sql += `And O.I_ID <>'0' `;
            }

            const result = await db.query(sql);
            // console.log("result", result)
            const inputObject = result[0];

            T_Total_Sales = 0;
            T_Total_Costs = 0;
            T_Total_Qty = 0;
            T_TOTAL_SALES_AFTER_RETURNS = 0;
            T_Total_Tax = 0;
            T_Total_Gold = 0;
            T_TOTAL_SILVER = 0;
            T_TOTAL_PLATINUM = 0;

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    // console.log(inputObject[key]);
                    T_Total_Qty = T_Total_Qty + inputObject[key].Qty;
                    T_Total_Sales = T_Total_Sales + inputObject[key].Final_Price;
                    T_Total_Costs = T_Total_Costs + inputObject[key].Cost;
                    T_TOTAL_SALES_AFTER_RETURNS = T_TOTAL_SALES_AFTER_RETURNS + inputObject[key].Final_Price;
                    T_Total_Tax = T_Total_Tax + inputObject[key].Vat_Amount;
                    // console.log(key, 'key');
                    // console.log(inputObject[key], 'value');
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date = moment.utc(inputObject[key].Date).format(
                            "DD-MMM-yyyy, HH:mm:ss"
                        );
                    }
                    flatArray.push(inputObject[key]);
                }
            }

        }
        else if (Inventory_Type === "diamond" || Inventory_Type === "gold") {
            console.log('diamond or gold : ', Inventory_Type);
            sql = `Select  Od.Barcode,C.Name,o.I_ID As [Inv/Ret#],O.O_Date As [Date],o.O_ID As [Order#],I.Category,I.Description,Price,
            od.Qty,od.qty_R, od.Total_Price, od.Item_Discount, od.Final_Price, ((Price  * qty_R) - (Price*Qty_R)*0.01*(item_discount)) As [Final Price After Return],
         Case od.Stock_Type when '9K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_9K_Value}/${Frm_Main.Main_Gold_Fund_Type}) 
            when '18K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_18K_Value}/${Frm_Main.Main_Gold_Fund_Type})
            when '14K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_14K_Value}/${Frm_Main.Main_Gold_Fund_Type}) 
            when '21K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_21K_Value}/${Frm_Main.Main_Gold_Fund_Type}) 
            when '22K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_22K_Value}/${Frm_Main.Main_Gold_Fund_Type}) 
            when '24K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_24K_Value}/${Frm_Main.Main_Gold_Fund_Type}) Else '0' End As [Equiv Weight],
         Case when od.item_type ='Piece' Then (od.Cost_price*od.qty) Else od.cost_price END As [Cost] ,
            Weight_Diamond_A,Weight_OS,Stock_Type,I.Inventory_Type,od.Weight_Silver,od.Weight_Platinum,
         Case od.Stock_Type when '9K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_9K_Value}/750) 
            when '18K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_18K_Value}/750) 
            when '14K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_14K_Value}/750) 
            when '21K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_21K_Value}/750) 
            when '22K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_22K_Value}/750) 
            when '24K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_24K_Value}/750)
            Else '0' End As [Weight 18K],
            o.Counter,o.Employee,I.Collection,od.Vat_Percentage,od.Vat_Amount,I.Model`;
            if (withImagesFlag) {
                sql += `,I.Image_DB `
            }
            sql += `,O.Source,Od.Warehouse from Order_Main O, Order_Details OD,Clients C, Inventory I where  I.ID= od.Stock_ID And C.ID=O.C_ID 
            And  OD.Entry_Date=O.O_Date And O.O_ID = OD.O_ID And od.Inventory_Type <>'Stones'
            And Od.Entry_Date between '${fromDate}' And '${toDate}'  
            And od.delete_Flag='0'  `

            if (barcode) {
                sql += `And od.barcode = '${barcode}'`;
            }
            if (T_Invoice_Number) {
                sql += `And o.I_ID = '${T_Invoice_Number}' `
            }
            if (Model) {
                sql += `And I.Model like '%${Model}%'`;
            }
            if (External_Ref_Number) {
                sql += `And I.External_Ref_Number like '%${External_Ref_Number}%'`;
            }
            if (Inventory_Type === "gold") {
                sql += ` And (I.Inventory_Type = 'Purchase Order' Or I.Inventory_Type = 'Gold PO' )`;
            } else {
                sql += ` And (I.Inventory_Type = 'Diamond PO' )`;
            }

            if (openOrdersFlag) {
                sql += ` And O.I_ID <>'0' `;
            }

            if (CT_ID) {
                sql += ` And od.CT_ID='${CT_ID}'`;
            }

            if (S_ID) {
                sql += ` AND od.S_ID = '${S_ID}'`;
            }

            if (Source) {
                sql += ` AND o.Source = '${Source}'`;
            }

            if (Collection) {
                sql += ` And I.Collection='${Collection}'`;
            }

            if (description) {
                sql += ` And  od.description Like '%${description}%'`;
            }

            if (Warehouse) {
                sql += ` And od.Warehouse = '${Warehouse}'`;
            }
            sql += `UNION ALL Select  Od.Barcode,C.Name,ord.Return_Number,Orr.Entry_Date As [Date],o.O_ID As [Order#],I.Category,
            'Returned- '+ od.Description,ord.Price*(-1) , ord.qty*(-1),ord.qty*(-1), ord.Price*(-1)* ord.qty, ord.Item_Discount,
            ord.Final_Price*(-1),ord.Final_Price*(-1), (Case od.Stock_Type when '9K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_9K_Value}/${Frm_Main.Main_Gold_Fund_Type}) when '18K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_18K_Value}/${Frm_Main.Main_Gold_Fund_Type}) when '14K' Then (od.Weight_Gold* ${Frm_Main.Stock_Type_14K_Value}/${Frm_Main.Main_Gold_Fund_Type}) when '21K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_21K_Value}/${Frm_Main.Main_Gold_Fund_Type}) when '22K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_22K_Value}/${Frm_Main.Main_Gold_Fund_Type}) when '24K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_24K_Value}/${Frm_Main.Main_Gold_Fund_Type}) Else '0' End ) *(-1) As [Equiv Weight] ,
            ord.total_Cost*(-1),Weight_Diamond_A,Weight_OS,od.Stock_Type,od.Inventory_Type,od.Weight_Silver,od.Weight_Platinum,
            (Case od.Stock_Type when '9K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_9K_Value}/750) when '18K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_18K_Value}/750) when '14K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_14K_Value}/750) when '21K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_21K_Value}/750) when '22K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_22K_Value}/750) when '24K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_24K_Value}/750) Else '0' End ) *(-1) As [Weight18K] ,
            o.Counter,o.Employee   ,I.Collection,ord.Vat_Percentage,ord.Vat_Amount *(-1),I.Model`;

            if (withImagesFlag) {
                sql += ` ,I.Image_DB `;
            }

            sql += ` ,O.Source,Ord.Warehouse   from Order_Main O, Order_Details OD,ORder_return_details ord,Clients C, Order_Return Orr , Inventory I
            where  I.ID= od.Stock_ID And orr.Invoice_number=O.I_ID   And ord.Entry_Date=orr.Entry_Date 
            And ord.delete_Flag='0' And  orr.return_number =ord.return_number And C.ID=O.C_ID And ord.OD_ID=od.ID 
            And ord.Delete_Flag='0' And  OD.Entry_Date=O.O_Date And O.O_ID = OD.O_ID  And od.Inventory_Type <>'Stones'
            And Orr.Entry_Date between '${fromDate}' And '${toDate}'
            And od.delete_Flag='0'  `;

            if (barcode) {
                sql += ` AND od.barcode = '${barcode}'`;
            }

            if (CT_ID) {
                sql += ` AND od.CT_ID = '${CT_ID}'`;
            }

            if (T_Invoice_Number) {
                sql += ` AND ord.Return_Number = '${T_Invoice_Number}'`;
            }

            if (openOrdersFlag) {
                sql += ` AND O.I_ID <> '0'`;
            }

            if (External_Ref_Number) {
                sql += ` AND I.External_Ref_Number LIKE '%${External_Ref_Number}%'`;
            }

            if (Source) {
                sql += ` AND o.Source = '${Source}'`;
            }

            if (Collection) {
                sql += ` AND I.Collection = '${Collection}'`;
            }

            if (Model) {
                sql += ` AND I.Model LIKE '%${Model}%'`;
            }

            if (S_ID) {
                sql += ` AND od.S_ID = '${S_ID}'`;
            }

            if (description) {
                sql += ` AND od.description LIKE '%${description}%'`;
            }

            if (Warehouse) {
                sql += ` AND ord.Warehouse = '${Warehouse}'`;
            }

            if (Inventory_Type === "gold") {
                sql += ` AND(I.Inventory_Type = 'Purchase Order' OR I.Inventory_Type = 'Gold PO')`;
            } else {
                sql += ` AND(I.Inventory_Type = 'Diamond PO')`;
            }

            const result = await db.query(sql);
            // console.log("result", result)
            const inputObject = result[0];

            T_Total_Sales = 0;
            T_Total_Costs = 0;
            T_Total_Qty = 0;
            T_TOTAL_SALES_AFTER_RETURNS = 0;
            T_Total_Tax = 0;
            T_Total_Gold = 0;
            T_TOTAL_SILVER = 0;
            T_TOTAL_PLATINUM = 0;

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    // console.log(inputObject[key]);
                    T_Total_Qty = T_Total_Qty + inputObject[key].Qty;
                    T_Total_Sales = T_Total_Sales + inputObject[key].Final_Price;
                    T_Total_Costs = T_Total_Costs + inputObject[key].Cost;
                    T_TOTAL_SALES_AFTER_RETURNS = T_TOTAL_SALES_AFTER_RETURNS + inputObject[key].Final_Price;
                    T_Total_Tax = T_Total_Tax + inputObject[key].Vat_Amount;
                    if(inputObject[key].Qty > 0){
                        T_Total_Gold = T_Total_Gold + (inputObject[key]['Equiv Weight'] * inputObject[key].Qty);
                        T_TOTAL_SILVER = T_TOTAL_SILVER + (inputObject[key].Weight_Silver * inputObject[key].Qty);
                        T_TOTAL_PLATINUM = T_TOTAL_PLATINUM + (inputObject[key].Weight_Platinum * inputObject[key].Qty);
                    }else{
                        T_Total_Gold = T_Total_Gold + (inputObject[key]['Equiv Weight'] * inputObject[key].Qty) * (-1);
                        T_TOTAL_SILVER = T_TOTAL_SILVER + (inputObject[key].Weight_Silver * inputObject[key].Qty * (-1));
                        T_TOTAL_PLATINUM = T_TOTAL_PLATINUM + (inputObject[key].Weight_Platinum * inputObject[key].Qty * (-1));
                    }
                    // console.log(key, 'key');
                    // console.log(inputObject[key], 'value');
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date = moment.utc(inputObject[key].Date).format(
                            "DD-MMM-yyyy, HH:mm:ss"
                        );
                    }
                    flatArray.push(inputObject[key]);
                }
            }

        }
        else if (Inventory_Type === "gems") {
            console.log('gems');
            sql = `Select  Od.Barcode,C.Name,o.I_ID As [Inv/Ret#],O.O_Date As [Date],o.O_ID As [Order#],I.Category,I.Description,Price,
            od.Qty,od.qty_R, od.Total_Price, od.Item_Discount, od.Final_Price,
            ((Price  * qty_R) - (Price*Qty_R)*0.01*(item_discount)) As [Final Price After Return],
            od.cost_price ,
            Weight_Diamond_A As [Carat],
            od.Invoice_Text,
            od.Weight_Silver,od.Weight_Platinum,'0',o.Counter,o.Employee,od.Vat_Percentage,od.Vat_Amount`;

            if (withImagesFlag) {
                sql += `,I.Image_DB`;
            }
            sql += `,O.Source,Od.Warehouse from Order_Main O, Order_Details OD,Clients C, Stones_Inventory I
            where  I.ID= od.Stock_ID And C.ID=O.C_ID 
            And  OD.Entry_Date=O.O_Date And O.O_ID = OD.O_ID And od.Inventory_Type = 'Stones'
            And Od.Entry_Date between '${fromDate}' And '${toDate}'  
            And od.delete_Flag='0' `

            if (barcode) {
                sql += ` AND od.barcode = '${barcode}' `;
            }

            if (CT_ID) {
                sql += ` AND od.CT_ID = '${CT_ID}' `;
            }

            if (T_Invoice_Number) {
                sql += ` AND o.I_ID = '${T_Invoice_Number}' `;
            }

            if (S_ID) {
                sql += ` AND od.S_ID = '${S_ID}' `;
            }

            if (External_Ref_Number) {
                sql += ` AND I.External_Ref_Number LIKE '%${External_Ref_Number}%' `;
            }

            if (description) {
                sql += ` AND od.description LIKE '%${description}%' `;
            }

            if (Source) {
                sql += ` AND o.Source = '${Source}' `;
            }

            if (openOrdersFlag) {
                sql += ` AND O.I_ID <> '0' `;
            }

            if (Warehouse) {
                sql += ` AND od.Warehouse = '${Warehouse}' `;
            }

            sql += `UNION ALL Select  Od.Barcode,C.Name,ord.Return_Number,Orr.Entry_Date As [Date],o.O_ID As [Order#],I.Category,
            'Returned- '+ od.Description,ord.Price*(-1) , ord.qty*(-1),ord.qty*(-1), ord.Price*(-1)* ord.qty, ord.Item_Discount,
            ord.Final_Price*(-1),ord.Final_Price*(-1), 
            ord.total_Cost*(-1),Weight_Diamond_A,    od.Invoice_Text,
            od.Weight_Silver,od.Weight_Platinum,'0',o.Counter,o.Employee,Ord.Vat_Percentage,Ord.Vat_Amount*(-1)`

            if (withImagesFlag) {
                sql += `,I.Image_DB `
            }

            sql += ` ,O.Source,Ord.Warehouse from Order_Main O, Order_Details OD,ORder_return_details ord,Clients C, Order_Return Orr , Stones_Inventory I where  I.ID= od.Stock_ID 
            And ord.delete_Flag='0' And  orr.return_number =ord.return_number And C.ID=O.C_ID And ord.OD_ID=od.ID 
            And ord.Delete_Flag='0' And  OD.Entry_Date=O.O_Date And O.O_ID = OD.O_ID  And od.Inventory_Type ='Stones'
            And Orr.Entry_Date between '${fromDate}' And '${toDate}'
            And od.delete_Flag='0'  `

            if (barcode) {
                sql += ` AND od.barcode = '${barcode}' `;
            }

            if (CT_ID) {
                sql += ` AND od.CT_ID = '${CT_ID}' `;
            }

            if (T_Invoice_Number) {
                sql += ` AND ord.Return_Number = '${T_Invoice_Number}' `;
            }

            if (S_ID) {
                sql += ` AND od.S_ID = '${S_ID}' `;
            }

            if (description) {
                sql += ` AND od.description LIKE '%${description}%' `;
            }

            if (External_Ref_Number) {
                sql += ` AND I.External_Ref_Number LIKE '%${External_Ref_Number}%' `;
            }

            if (Warehouse) {
                sql += ` AND ord.Warehouse = '${Warehouse}' `;
            }

            if (openOrdersFlag) {
                sql += ` AND O.I_ID <> '0' `;
            }

            // Execute the SQL query

            const result = await db.query(sql);
            // console.log("result", result)
            const inputObject = result[0];

            T_Total_Sales = 0;
            T_Total_Costs = 0;
            // T_Total_Qty = 0;
            T_TOTAL_SALES_AFTER_RETURNS = 0;
            T_Total_Tax = 0;
            T_Total_Gold = 0;


            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    // console.log(inputObject[key]);
                    T_Total_Sales = T_Total_Sales + inputObject[key].Final_Price;
                    T_TOTAL_SALES_AFTER_RETURNS = T_TOTAL_SALES_AFTER_RETURNS + inputObject[key].Final_Price;
                    // T_Total_Qty = T_Total_Qty + inputObject[key].Qty;
                    T_Total_Costs = T_Total_Costs + inputObject[key].Cost;
                    T_Total_Tax = T_Total_Tax + inputObject[key].Vat_Amount;

                    // console.log(key, 'key');
                    // console.log(inputObject[key], 'value');
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date = moment.utc(inputObject[key].Date).format(
                            "DD-MMM-yyyy, HH:mm:ss"
                        );
                    }
                    flatArray.push(inputObject[key]);
                }
            }

        }
        else {
            console.log('all case last else');
            sql = `Select  Od.Barcode,C.Name,o.I_ID As [Inv/Ret#],O.O_Date As [Date],o.O_ID As [Order#],I.Category,I.Description,Price,
            od.Qty,od.qty_R, od.Total_Price, od.Item_Discount, od.Final_Price, ((Price  * qty_R) - (Price*Qty_R)*0.01*(item_discount)) As [Final Price After Return],
             Case od.Stock_Type when '9K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_9K_Value}/${Frm_Main.Main_Gold_Fund_Type}) when '18K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_18K_Value}/${Frm_Main.Main_Gold_Fund_Type}) when '14K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_14K_Value}/${Frm_Main.Main_Gold_Fund_Type}) when '21K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_21K_Value}/${Frm_Main.Main_Gold_Fund_Type}) when '22K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_22K_Value}/${Frm_Main.Main_Gold_Fund_Type}) when '24K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_24K_Value}/${Frm_Main.Main_Gold_Fund_Type}) Else '0' End As [Equiv Weight],
             Case when od.item_type ='Piece' Then (od.Cost_price*od.qty) Else od.cost_price END As [Cost] ,
                Weight_Diamond_A,Weight_OS,Stock_Type,od.Inventory_Type,od.Invoice_Text,od.Weight_Silver,od.Weight_Platinum,
             Case od.Stock_Type when '9K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_9K_Value}/750) when '18K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_18K_Value}/750) when '14K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_14K_Value}/${Frm_Main.Main_Gold_Fund_Type}) when '21K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_21K_Value}/750) when '22K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_22K_Value}/750) when '24K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_24K_Value}/750) Else '0' End As [Weight 18K],
            o.Counter,o.Employee,I.Collection,od.Vat_Percentage,od.Vat_Amount,I.Model`
            if (withImagesFlag) {
                sql += `,I.Image_DB `
            }
            sql += `,O.Source,Od.Warehouse from Order_Main O, Order_Details OD,Clients C, Inventory I where  I.ID= od.Stock_ID And C.ID=O.C_ID 
            And  OD.Entry_Date=O.O_Date And O.O_ID = OD.O_ID And od.Inventory_Type <>'Stones'
            And Od.Entry_Date between '${fromDate}' And '${toDate}'  
            And od.delete_Flag='0'  `

            if (barcode) {
                sql += ` And od.barcode = '${barcode}' `
            }
            if (CT_ID) {
                sql += ` And od.CT_ID='${CT_ID}' `
            }
            if (S_ID) {
                sql += ` And od.S_ID='${S_ID}' `
            }
            if (Source) {
                sql += ` And o.Source='${Source}' `
            }
            if(exludeOthers){
                sql += ` And O.I_ID <>'0' `
            }
            if(Collection){
                sql += ` And I.Collection='${Collection}' `
            }
            if(External_Ref_Number){
                sql += ` And I.External_Ref_Number like '%${External_Ref_Number}%' `
            }
            if(description){
                sql += ` And  od.description Like '%${description}%' `
            }
            if(Model){
                sql += ` And I.Model like '%${Model}%' `
            }
            if(Warehouse){
                sql += ` And od.Warehouse='${Warehouse}' `
            }
            if(T_Invoice_Number){
                sql += ` And o.I_ID = '${T_Invoice_Number}' `
            }

            // ADDING THE SERVICES SALES

            sql += `Union All Select  Od.Barcode,C.Name,o.I_ID As [Inv/Ret#],O.O_Date As [Date],o.O_ID As [Order#],
            'SERVICE' As [Category] ,Od.Description,Price,
            od.Qty,od.qty_R, od.Total_Price, od.Item_Discount, od.Final_Price,
            ((Price  * qty_R) - (Price*Qty_R)*0.01*(item_discount)) As [Final Price After Return],
            '0' As [Equiv Weight],
            od.Cost_price*od.qty As [Cost] ,
            Weight_Diamond_A,Weight_OS,Stock_Type,od.Inventory_Type,od.Invoice_Text,od.Weight_Silver,od.Weight_Platinum,
            '0' As [Weight 18K],
            o.Counter,o.Employee,'' As [Collection],od.Vat_Percentage,od.Vat_Amount,'' As [Model] `

            if(withImagesFlag){
                sql += `, CAST(0x424d42000000000000003e0000002800000001000000010000000100010000000000040000000000000000000000000000000000000000000000ffffff008000000000 As varbinary(max)) As [Image]`
            }

            sql += ` ,O.Source,Od.Warehouse from Order_Main O, Order_Details OD,Clients C where   C.ID=O.C_ID 
            And  OD.Entry_Date=O.O_Date And O.O_ID = OD.O_ID And od.Inventory_Type = 'Service'
            And Od.Entry_Date between '${fromDate}' And '${toDate}'  
            And od.delete_Flag='0'  `

            if (barcode) {
                sql += ` And od.barcode = '${barcode}' `
            }
            if (CT_ID) {
                sql += ` And od.CT_ID='${CT_ID}' `
            }
            if (S_ID) {
                sql += ` And od.S_ID='${S_ID}' `
            }
            if(exludeOthers){
                sql += ` And O.I_ID <>'0' `
            }
            if(External_Ref_Number){
                sql += ` And I.External_Ref_Number like '%${External_Ref_Number}%' `
            }
            if (Source) {
                sql += ` And o.Source='${Source}' `
            }
            if(Collection || Model){
                sql += ` And  1=0 `
            }
            if(description){
                sql += ` And  od.description Like '%${description}%' `
            }
            if(Warehouse){
                sql += ` And od.Warehouse='${Warehouse}' `
            }
            if(T_Invoice_Number){
                sql += ` And o.I_ID = '${T_Invoice_Number}' `
            }

            // SERVICES SALES

            sql += `UNION ALL Select  Od.Barcode,C.Name,ord.Return_Number,Orr.Entry_Date As [Date],
            o.O_ID As [Order#],'SERVICE' As [Category],
            'Returned- '+ od.Description,ord.Price*(-1) , ord.qty*(-1),ord.qty*(-1), ord.Price*(-1)* ord.qty, 
            ord.Item_Discount,
            ord.Final_Price*(-1),ord.Final_Price*(-1), '0' As [Equiv Weight] ,
            ord.total_Cost*(-1),Weight_Diamond_A,Weight_OS,od.Stock_Type,od.Inventory_Type,od.Invoice_Text,
            od.Weight_Silver,od.Weight_Platinum,
            '0' As [Weight18k] ,
            o.Counter,o.Employee  ,'' ,ord.Vat_Percentage,ord.Vat_Amount  *(-1),''`

            if(withImagesFlag){
                sql += ` , CAST(0x424d42000000000000003e0000002800000001000000010000000100010000000000040000000000000000000000000000000000000000000000ffffff008000000000 As varbinary(max)) As [Image] `
            }

            sql += ` ,O.Source,Ord.Warehouse from Order_Main O, Order_Details OD,ORder_return_details ord,Clients C, Order_Return Orr  where   
            ord.delete_Flag='0' And  orr.return_number =ord.return_number And C.ID=O.C_ID And ord.OD_ID=od.ID And orr.Invoice_number=O.I_ID   And ord.Entry_Date=orr.Entry_Date 
            And ord.Delete_Flag='0' And  OD.Entry_Date=O.O_Date And O.O_ID = OD.O_ID  And od.Inventory_Type = 'Service'
            And Orr.Entry_Date between '${fromDate}' And '${toDate}'
            And od.delete_Flag='0'  `

            if (barcode) {
                sql += ` And od.barcode = '${barcode}' `
            }
            if(T_Invoice_Number){
                sql += ` And ord.Return_Number = '${T_Invoice_Number}' `
            }
            if(External_Ref_Number){
                sql += ` And I.External_Ref_Number like '%${External_Ref_Number}%' `
            }
            if(description){
                sql += ` And  od.description Like '%${description}%' `
            }
            if(exludeOthers){
                sql += ` And O.I_ID <>'0' `
            }
            if (Source) {
                sql += ` And o.Source='${Source}' `
            }
            if(Warehouse){
                sql += ` And ord.Warehouse='='${Warehouse}' `
            }
            if(Collection || Model){
                sql += ` And  1=0 `
            }

            // Add Returns Here

            // SERVICES SALES

            sql += `UNION ALL Select  Od.Barcode,C.Name,ord.Return_Number,Orr.Entry_Date As [Date],o.O_ID As [Order#],I.Category,
            'Returned- '+ od.Description,ord.Price*(-1) , ord.qty*(-1),ord.qty*(-1), ord.Price*(-1)* ord.qty, ord.Item_Discount,
            ord.Final_Price*(-1),ord.Final_Price*(-1), (Case od.Stock_Type 
            when '9K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_9K_Value}/${Frm_Main.Main_Gold_Fund_Type}) when '18K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_18K_Value}/${Frm_Main.Main_Gold_Fund_Type}) when '14K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_14K_Value}/${Frm_Main.Main_Gold_Fund_Type}) when '21K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_21K_Value}/${Frm_Main.Main_Gold_Fund_Type}) when '22K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_22K_Value}/${Frm_Main.Main_Gold_Fund_Type}) when '24K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_24K_Value}/${Frm_Main.Main_Gold_Fund_Type}) Else '0' End ) *(-1) As [Equiv Weight] ,
            ord.total_Cost*(-1),Weight_Diamond_A,Weight_OS,od.Stock_Type,od.Inventory_Type,od.Invoice_Text,
            od.Weight_Silver,od.Weight_Platinum,
            (Case od.Stock_Type 
            when '9K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_9K_Value}/750) when '18K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_18K_Value}/750) when '14K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_14K_Value}/750) when '21K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_21K_Value}/750) when '22K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_22K_Value}/750) when '24K' Then (od.Weight_Gold*${Frm_Main.Stock_Type_24K_Value}/750) Else '0' End ) *(-1) As [Weight18k] ,
            o.Counter,o.Employee  ,I.Collection ,ord.Vat_Percentage,ord.Vat_Amount  *(-1),I.Model`

            if(withImagesFlag){
                sql += `,I.Image_DB `
            }

            sql += ` ,O.Source,Ord.Warehouse from Order_Main O, Order_Details OD,ORder_return_details ord,Clients C, Order_Return Orr , Inventory I where  I.ID= od.Stock_ID 
            And ord.delete_Flag='0' And  orr.return_number =ord.return_number And C.ID=O.C_ID And ord.OD_ID=od.ID 
            And ord.Delete_Flag='0' And  OD.Entry_Date=O.O_Date And O.O_ID = OD.O_ID  And od.Inventory_Type <>'Stones' And orr.Invoice_number=O.I_ID   And ord.Entry_Date=orr.Entry_Date 
            And Orr.Entry_Date between '${fromDate}' And '${toDate}'
            And od.delete_Flag='0' `

            if (barcode) {
                sql += ` And od.barcode = '${barcode}' `
            }
            if(Model){
                sql += ` And I.Model like '%${Model}%' `
            }
            if(T_Invoice_Number){
                sql += ` And ord.Return_Number = '${T_Invoice_Number}' `
            }
            if (CT_ID) {
                sql += ` And od.CT_ID='${CT_ID}' `
            }
            if (S_ID) {
                sql += ` And od.S_ID='${S_ID}' `
            }
            if(External_Ref_Number){
                sql += ` And I.External_Ref_Number like '%${External_Ref_Number}%' `
            }
            if (Source) {
                sql += ` And o.Source='${Source}' `
            }
            if(description){
                sql += ` And  od.description Like '%${description}%' `
            }
            if(Collection){
                sql += ` And I.Collection='${Collection}' `
            }
            if(exludeOthers){
                sql += ` And O.I_ID <>'0' `
            }
            if(Warehouse){
                sql += ` And ord.Warehouse='${Warehouse}' `
            }

            // Now Retrieve the Gems Sales

            sql += `union all Select  Od.Barcode,C.Name,o.I_ID As [Inv/Ret#],O.O_Date As [Date],o.O_ID As [Order#],I.Category,I.Description,Price,
                od.Qty,od.qty_R, od.Total_Price, od.Item_Discount, od.Final_Price,
                ((Price  * qty_R) - (Price*Qty_R)*0.01*(item_discount)) As [Final Price After Return],
                0,
                od.cost_price ,
                Weight_Diamond_A,Weight_OS,Stock_Type,od.Inventory_Type,od.Invoice_Text,od.Weight_Silver,od.Weight_Platinum,'0',
                o.Counter,o.Employee,'',od.Vat_Percentage,od.Vat_Amount,''`

            if(withImagesFlag){
                sql += `,I.Image_DB`
            }
            sql += `,O.Source,Od.Warehouse  from Order_Main O, Order_Details OD,Clients C, Stones_Inventory I
                where  I.ID= od.Stock_ID And C.ID=O.C_ID 
                And  OD.Entry_Date=O.O_Date And O.O_ID = OD.O_ID And od.Inventory_Type = 'Stones'
                And Od.Entry_Date between '${fromDate}' And '${toDate}'  
                And od.delete_Flag='0'  `

            if (barcode) {
                sql += ` And od.barcode = '${barcode}' `
            }
            if(T_Invoice_Number){
                sql += ` And o.I_ID = '${T_Invoice_Number}' `
            }
            if (CT_ID) {
                sql += ` And od.CT_ID='${CT_ID}' `
            }
            if (S_ID) {
                sql += ` And od.S_ID='${S_ID}' `
            }
            if(External_Ref_Number){
                sql += ` And I.External_Ref_Number like '%${External_Ref_Number}%' `
            }
            if (Source) {
                sql += ` And o.Source='${Source}' `
            }
            if(description){
                sql += ` And  od.description Like '%${description}%' `
            }
            if(Warehouse){
                sql += ` And od.Warehouse='${Warehouse}' `
            }
            if(exludeOthers){
                sql += ` And O.I_ID <>'0' `
            }
            sql += `UNION ALL Select  Od.Barcode,C.Name,ord.Return_Number,Orr.Entry_Date As [Date],o.O_ID As [Order#],I.Category,
            'Returned- '+ od.Description,ord.Price*(-1) , ord.qty*(-1),ord.qty*(-1), ord.Price*(-1)* ord.qty, ord.Item_Discount,
            ord.Final_Price*(-1),ord.Final_Price*(-1), 
            0 ,
            ord.total_Cost*(-1),Weight_Diamond_A,Weight_OS,od.Stock_Type,od.Inventory_Type,od.Invoice_Text,od.Weight_Silver,
            od.Weight_Platinum,'0',o.Counter,o.Employee  ,''  ,ord.Vat_Percentage,ord.Vat_Amount  *(-1),''`

            if(withImagesFlag){
                sql += `,I.Image_DB`
            }
            sql += `,O.Source,Ord.Warehouse  from Order_Main O, Order_Details OD,ORder_return_details ord,Clients C, Order_Return Orr , Stones_Inventory I where  I.ID= od.Stock_ID 
            And ord.delete_Flag='0' And  orr.return_number =ord.return_number And C.ID=O.C_ID And ord.OD_ID=od.ID 
            And ord.Delete_Flag='0' And  OD.Entry_Date=O.O_Date And O.O_ID = OD.O_ID  And od.Inventory_Type ='Stones' And orr.Invoice_number=O.I_ID   And ord.Entry_Date=orr.Entry_Date 
            And Orr.Entry_Date between '${fromDate}' And '${toDate}'
            And od.delete_Flag='0'  `

            if (barcode) {
                sql += ` And od.barcode = '${barcode}' `
            }
            if (CT_ID) {
                sql += ` And od.CT_ID='${CT_ID}' `
            }
            if (S_ID) {
                sql += ` And od.S_ID='${S_ID}' `
            }
            if(description){
                sql += ` And  od.description Like '%${description}%' `
            }
            if(External_Ref_Number){
                sql += ` And I.External_Ref_Number like '%${External_Ref_Number}%' `
            }
            if (Source) {
                sql += ` And o.Source='${Source}' `
            }
            if(T_Invoice_Number){
                sql += ` And ord.Return_Number = '0' `
            }
            if(exludeOthers){
                sql += ` And O.I_ID <>'0' `
            }
            if(Warehouse){
                sql += `  And ord.Warehouse='${Warehouse}' `
            }

            const result = await db.query(sql);
            // console.log("result", result)
            const inputObject = result[0];

            T_Total_Sales = 0;
            T_Total_Costs = 0;
            T_Total_Qty = 0;
            T_TOTAL_SALES_AFTER_RETURNS = 0;
            T_Total_Tax = 0;
            T_Total_Gold = 0;
            T_TOTAL_SILVER = 0;
            T_TOTAL_PLATINUM = 0;

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    // console.log(inputObject[key]);
                    T_Total_Qty = T_Total_Qty + inputObject[key].Qty;
                    T_Total_Sales = T_Total_Sales + inputObject[key].Final_Price;
                    T_Total_Costs = T_Total_Costs + inputObject[key].Cost;
                    T_TOTAL_SALES_AFTER_RETURNS = T_TOTAL_SALES_AFTER_RETURNS + inputObject[key].Final_Price;
                    T_Total_Tax = T_Total_Tax + inputObject[key].Vat_Amount;
                    if(inputObject[key].Qty > 0){
                        T_Total_Gold = T_Total_Gold + (inputObject[key]['Equiv Weight'] * inputObject[key].Qty);
                        T_TOTAL_SILVER = T_TOTAL_SILVER + (inputObject[key].Weight_Silver * inputObject[key].Qty);
                        T_TOTAL_PLATINUM = T_TOTAL_PLATINUM + (inputObject[key].Weight_Platinum * inputObject[key].Qty);
                    }else{
                        T_Total_Gold = T_Total_Gold + (inputObject[key]['Equiv Weight'] * inputObject[key].Qty) * (-1);
                        T_TOTAL_SILVER = T_TOTAL_SILVER + (inputObject[key].Weight_Silver * inputObject[key].Qty * (-1));
                        T_TOTAL_PLATINUM = T_TOTAL_PLATINUM + (inputObject[key].Weight_Platinum * inputObject[key].Qty * (-1));
                    }
                    // console.log(key, 'key');
                    // console.log(inputObject[key], 'value');
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date = moment.utc(inputObject[key].Date).format(
                            "DD-MMM-yyyy, HH:mm:ss"
                        );
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        }

        T_Total_Revenue = T_Total_Sales - T_Total_Costs;

        T_Total_Revenue_Percentage = (T_Total_Revenue / T_Total_Costs) * 100;

        const totals = {
            T_Total_Sales : T_Total_Sales.toFixed(2),
            T_Total_Costs : T_Total_Costs.toFixed(2),
            T_Total_Qty : T_Total_Qty.toFixed(2),
            T_TOTAL_SALES_AFTER_RETURNS : T_TOTAL_SALES_AFTER_RETURNS.toFixed(2),
            T_Total_Tax : T_Total_Tax.toFixed(2),
            T_Total_Gold : T_Total_Gold.toFixed(2),
            T_TOTAL_SILVER : T_TOTAL_SILVER.toFixed(2),
            T_TOTAL_PLATINUM : T_TOTAL_PLATINUM.toFixed(2),
            T_Total_Revenue : T_Total_Revenue.toFixed(2),
            T_Total_Revenue_Percentage : T_Total_Revenue_Percentage.toFixed(2),
        }

        res.status(200).json({records: flatArray, totals: totals});
    } catch (error) {
        console.log("error", error);

        res.status(500).json({message: error.message});
    }
};

const getSalesPerClient = async (req, res, next) => {
    try {
        const base64String = req.header("Information");
        console.log(base64String, "String from header");
        // console.log(token)
        const decodedString = Buffer.from(base64String, "base64").toString("utf-8");

        const dbConfig = JSON.parse(decodedString);

        const flatArray = [];

        const {
            Warehouse,
            Collection,
            External_Ref_Number,
            barcode,
            Inventory_Type,
            exludeOthers,
            Model,
            allDates,
            fromDate,
            toDate,
            CT_ID,
            S_ID,
            Source,
            quantity,
            quantityLessThan,
            description,
            currency,
            withImagesFlag,
            openOrdersFlag,
        } = req.body;

        console.log("reqbody", req.body);

        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);
        let sql = "";

        if (Inventory_Type === "services") {
            sql = `
    SELECT Temp.Name, SUM(Temp.Total_QTY) as [Total QTY], SUM(Temp.Total_Price) as [Total Price]
            FROM(
                SELECT 
            C.Name,
                SUM(od.Qty) as [Total_Qty],
                SUM(od.Final_Price) as [Total_Price],
                '0' as [Total_Equiv_Weight]
        FROM 
            Order_Main O
            JOIN Order_Details OD ON O.O_ID = OD.O_ID
            JOIN Clients C ON C.ID = O.C_ID
        WHERE 
            OD.Inventory_Type = 'SERVICE'
            AND OD.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
            AND od.delete_Flag = '0'
                `;

            if (Warehouse) {
                sql += ` AND od.warehouse = '${Warehouse}'`;
            }

            sql += `
        GROUP BY C.Name

        UNION ALL

        SELECT 
            C.Name,
                SUM(ord.Qty) * (-1),
                SUM(ord.Final_Price) * (-1),
                '0'
        FROM 
            Order_Main O
            JOIN Order_Details OD ON O.O_ID = OD.O_ID
            JOIN Order_return_details ord ON ord.OD_ID = od.ID
            JOIN Clients C ON C.ID = O.C_ID
            JOIN Order_Return Orr ON Orr.return_number = ord.return_number
        WHERE 
            ord.delete_Flag = '0'
            AND orr.return_number = ord.return_number
            AND ord.Delete_Flag = '0'
            AND OD.Entry_Date = O.O_Date
            AND O.O_ID = OD.O_ID
            AND OD.Inventory_Type = 'SERVICE'
            AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
            AND od.delete_Flag = '0'
            AND orr.Invoice_number = O.I_ID
            AND ord.Entry_Date = orr.Entry_Date
            AND OD.Entry_Date = O.O_Date
                `;

            if (Warehouse) {
                sql += ` AND od.warehouse = '${Warehouse}'`;
            }

            sql += `
        GROUP BY C.Name
            ) as Temp
    GROUP BY Temp.Name
                `;

            // Execute the SQL query

            const result = await db.query(sql);
            // console.log("result", result)
            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date = moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        } else if (Inventory_Type === "gold") {
            sql = `
    SELECT Temp.Name, SUM(Temp.Total_QTY) as [Total QTY], SUM(Temp.Total_Price) as [Total Price], SUM(Temp.Total_Equiv_Weight) as [Total Equiv Weight]
            FROM(
                SELECT 
            C.Name,
                SUM(od.Qty) AS[Total_QTY],
                SUM(od.Final_Price) AS[Total_Price],
                SUM(
                    CASE od.Stock_Type 
                    WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                    WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                    WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                    WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                    WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                    ELSE 0 
                END
                ) AS[Total_Equiv_Weight]
        FROM 
            Order_Main O
            JOIN Order_Details OD ON O.O_ID = OD.O_ID
            JOIN Clients C ON C.ID = O.C_ID
            JOIN Inventory I ON I.ID = od.Stock_ID
            JOIN Suppliers S ON I.S_ID = S.ID
        WHERE 
            OD.Inventory_Type <> 'Stones'
            AND OD.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
            AND od.delete_Flag = '0'
                `;

            if (Warehouse) {
                sql += ` AND od.warehouse = '${Warehouse}'`;
            }

            sql += `
        GROUP BY C.Name

        UNION ALL

        SELECT 
            C.Name,
                SUM(ord.Qty) * (-1),
                SUM(ord.Final_Price) * (-1),
                SUM(
                    CASE od.Stock_Type
                    WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                    WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                    WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                    WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                    WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                    ELSE 0 
                END
                ) * (-1) AS[Total_Equiv_Weight]
        FROM 
            Order_Main O
            JOIN Order_Details OD ON O.O_ID = OD.O_ID
            JOIN Order_return_details ord ON ord.OD_ID = od.ID
            JOIN Clients C ON C.ID = O.C_ID
            JOIN Order_Return Orr ON Orr.return_number = ord.return_number
            JOIN Inventory I ON I.ID = od.Stock_ID
            JOIN Suppliers S ON I.S_ID = S.ID
        WHERE 
            ord.delete_Flag = '0'
            AND orr.return_number = ord.return_number
            AND ord.Delete_Flag = '0'
            AND OD.Entry_Date = O.O_Date
            AND O.O_ID = OD.O_ID
            AND OD.Inventory_Type <> 'Stones'
            AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
            AND od.delete_Flag = '0'
            AND orr.Invoice_number = O.I_ID
            AND ord.Entry_Date = orr.Entry_Date
            AND OD.Entry_Date = O.O_Date
                `;

            if (Warehouse) {
                sql += ` AND od.warehouse = '${Warehouse}'`;
            }

            sql += `
        GROUP BY C.Name
            ) as Temp
    GROUP BY Temp.Name
`;

            // Execute the SQL query

            const result = await db.query(sql);
            // console.log("result", result)
            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date = moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        } else if (Inventory_Type === "gems") {
            sql = `Select Temp.Name, sum(Temp.Total_QTY) as [Total QTY], Sum(Temp.Total_Price) as [Total Price] From(`;

            sql += ` select C.Name, Sum(od.Qty) as [Total_QTY], Sum(od.Final_Price) as [Total_Price]
    from Order_Main O, Order_Details OD, Clients C, Stones_Inventory I, Suppliers S
    where I.S_ID = S.ID and I.ID = od.Stock_ID and   C.ID = O.C_ID and  OD.Entry_Date = O.O_Date and O.O_ID = OD.O_ID  
    and OD.Inventory_Type = 'Stones'
    and Od.Entry_Date between '${fromDate}' and '${toDate}'
    and od.delete_Flag = '0'  `;

            if (Warehouse) {
                sql += ` AND od.warehouse = '${Warehouse}'`;
            }

            sql += ` Group by C.Name`;

            sql += ` UNION ALL Select C.Name, (sum(ord.Qty) * (-1)) as [Total_QTY], Sum(ord.Final_Price) * (-1) as [Total_Price] 
    from Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr, Stones_Inventory I, Suppliers S
where I.S_ID = S.ID and  I.ID = od.Stock_ID and ord.delete_Flag = '0' and  orr.return_number = ord.return_number and C.ID = O.C_ID
and ord.OD_ID = od.ID and ord.Delete_Flag = '0' and  OD.Entry_Date = O.O_Date and O.O_ID = OD.O_ID    and OD.Inventory_Type = 'Stones'
and Orr.Entry_Date between '${fromDate}' and '${toDate}' and od.delete_Flag = '0'  
and orr.Invoice_number = O.I_ID  and ord.Entry_Date = orr.Entry_Date  and  OD.Entry_Date = O.O_Date`;

            if (Warehouse) {
                sql += ` AND od.warehouse = '${Warehouse}'`;
            }

            sql += " Group by  C.Name ) as Temp Group by Temp.Name";

            const result = await db.query(sql);
            // console.log("result", result)
            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date =  moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");;
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        } else {
            sql += `Select Temp.Name, sum(Temp.Total_QTY) as [Total QTY], Sum(Temp.Total_Price) as [Total Price], sum(Temp.Total_Equiv_Weight) as [Total_Equiv_Weight]
            From(
                `;

            sql += `select  C.Name, Sum(od.Qty) as [Total_Qty], Sum(od.Final_Price) as [Total_Price],
                Sum(case od.Stock_Type when '18K' then(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) when '14K' then(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) when '21K' then(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) when '22K' then(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) when '24K' then(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) Else '0' End) as [Total_Equiv_Weight]  
                        from Order_Main O, Order_Details OD, Clients C, Inventory I, Suppliers S
                        where I.S_ID = S.ID and I.ID = od.Stock_ID and   C.ID = O.C_ID and  OD.Entry_Date = O.O_Date and O.O_ID = OD.O_ID  
                        and OD.Inventory_Type <> 'Stones'
                        and Od.Entry_Date between '${fromDate}' and '${toDate}'
                        and od.delete_Flag = '0'  `;

            if (Warehouse) sql += "  And od.warehouse='" + Warehouse + "'";

            sql += " Group by  C.Name  ";

            sql += `
  UNION ALL
  SELECT C.Name, (SUM(ord.Qty) * (-1)), SUM(ord.Final_Price) * (-1),
                SUM(CASE od.Stock_Type
      WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      ELSE '0'
    END) * (-1)
  FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr, Inventory I, Suppliers S
  WHERE I.S_ID = S.ID
        AND I.ID = od.Stock_ID
        AND ord.delete_Flag = '0'
        AND orr.return_number = ord.return_number
        AND C.ID = O.C_ID
        AND ord.OD_ID = od.ID
        AND ord.Delete_Flag = '0'
        AND OD.Entry_Date = O.O_Date
        AND O.O_ID = OD.O_ID
        AND OD.Inventory_Type <> 'Stones'
        AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
        AND od.delete_Flag = '0'
        AND orr.Invoice_number = O.I_ID
        AND ord.Entry_Date = orr.Entry_Date
        AND OD.Entry_Date = O.O_Date
        AND od.warehouse = 'Safe Chubb office'

                `;

            if (Warehouse) {
                sql += ` AND od.warehouse = '${Warehouse}' `;
            }

            sql += " GROUP BY C.Name ";

            sql += ` UNION ALL SELECT C.Name,
                SUM(od.Qty) AS "Total",
                SUM(od.Final_Price) AS "Total Sales",
                SUM(CASE od.Stock_Type 
                            WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
                            WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
                            WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
                            WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
                            WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
                            ELSE '0' 
                        END) AS "Equiv Weight" 
            FROM Order_Main O, Order_Details OD, Clients C, Stones_Inventory I, Suppliers S 
            WHERE I.S_ID = S.ID 
                AND I.ID = od.Stock_ID 
                AND C.ID = O.C_ID 
                AND OD.Entry_Date = O.O_Date 
                AND O.O_ID = OD.O_ID 
                AND OD.Inventory_Type = 'Stones' 
                AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}' 
                AND od.delete_Flag = '0'`;

            if (Warehouse) {
                sql += "  And od.warehouse='" + Warehouse + "'";
            }

            sql += " Group by C.Name ";

            sql += `UNION ALL Select C.Name, (SUM(ord.Qty) * (-1)), SUM(ord.Final_Price) * (-1),
                SUM(CASE od.Stock_Type
                WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                ELSE '0' END) * (-1)
            FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr, Stones_Inventory I, Suppliers S
            WHERE I.S_ID = S.ID
                AND I.ID = od.Stock_ID
                AND ord.delete_Flag = '0'
                AND orr.return_number = ord.return_number
                AND C.ID = O.C_ID
                AND ord.OD_ID = od.ID
                AND ord.Delete_Flag = '0'
                AND OD.Entry_Date = O.O_Date
                AND O.O_ID = OD.O_ID
                AND OD.Inventory_Type = 'Stones'
                AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
                AND od.delete_Flag = '0'
                AND orr.Invoice_number = O.I_ID
                AND ord.Entry_Date = orr.Entry_Date
                AND OD.Entry_Date = O.O_Date`;

            if (Warehouse) {
                sql += `  And od.warehouse = '${Warehouse}'`;
            }

            sql += " Group by C.Name ";

            sql += `Union All select  C.Name, Sum(od.Qty) as [Total], Sum(od.Final_Price) as [Total Sales],
                '0' as [Equiv Weight]  
            from Order_Main O, Order_Details OD, Clients C 
            where  C.ID = O.C_ID and  OD.Entry_Date = O.O_Date and O.O_ID = OD.O_ID  
            and OD.Inventory_Type = 'SERVICE'
            and Od.Entry_Date between '${fromDate}' and '${toDate}'
            and od.delete_Flag = '0'  `;

            if (Warehouse) {
                sql += `  And od.warehouse = '${Warehouse}'`;
            }

            sql += " Group by C.Name ";

            sql += `  UNION ALL Select C.Name, (SUM(ord.Qty) * (-1)), (SUM(ord.Final_Price) * (-1)), '0'
         from Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr
         where ord.delete_Flag = '0' and orr.return_number = ord.return_number and C.ID = O.C_ID
         and ord.OD_ID = od.ID and ord.Delete_Flag = '0' and OD.Entry_Date = O.O_Date and O.O_ID = OD.O_ID
         and OD.Inventory_Type = 'SERVICE'
         and Orr.Entry_Date between '${fromDate}' and '${toDate}' and od.delete_Flag = '0'
         and orr.Invoice_number = O.I_ID and ord.Entry_Date = orr.Entry_Date and OD.Entry_Date = O.O_Date`;

            if (Warehouse) {
                sql += `  And od.warehouse = '${Warehouse}' `;
            }

            sql += ` Group by C.Name) as Temp
        
        Group by Temp.Name`;

            // Execute the SQL query

            const result = await db.query(sql);
            // console.log("result", result)
            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date =  moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");;
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        }

        res.status(200).json({records: flatArray});
    } catch (error) {
        console.log("error", error);
        res.status(500).json({message: error.message});
    }
};

const getSalesByCategory = async (req, res, next) => {
    try {
        const base64String = req.header("Information");
        console.log(base64String, "String from header");
        // console.log(token)
        const decodedString = Buffer.from(base64String, "base64").toString("utf-8");

        const dbConfig = JSON.parse(decodedString);

        const flatArray = [];

        const {Warehouse, Inventory_Type, fromDate, toDate} = req.body;

        console.log("reqbody", req.body);

        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);
        let query = "";

        if (Inventory_Type === "all") {
            // Your SQL queries
            query = `
    SELECT I.Category, SUM(od.Qty) as [Total QTY], SUM(od.Final_Price) as [Total Sales],
                SUM(CASE od.Stock_Type
      WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      ELSE 0
    END) as [Equiv Weight]
    FROM Order_Main O, Order_Details OD, Clients C, Inventory I, Suppliers S
    WHERE I.S_ID = S.ID AND I.ID = od.Stock_ID AND C.ID = O.C_ID AND OD.Entry_Date = O.O_Date
      AND Od.Inventory_Type <> 'Stones'
      AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY I.Category";

            // Continue with the UNION query
            query += `
    UNION ALL
    SELECT I.Category, SUM(ord.Qty), SUM(ord.Final_Price) * (-1),
                SUM(CASE od.Stock_Type
      WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      ELSE 0
    END) * (-1)
    FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr, Inventory I, Suppliers S
    WHERE I.S_ID = S.ID AND I.ID = od.Stock_ID AND ord.delete_Flag = '0' AND orr.return_number = ord.return_number
      AND Od.Inventory_Type <> 'Stones'
      AND C.ID = O.C_ID
      AND ord.OD_ID = od.ID
      AND ord.Delete_Flag = '0'
      AND OD.Entry_Date = O.O_Date
      AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY I.Category";

            // Continue with the second set of queries
            query += `
    UNION ALL
    SELECT I.Category, SUM(od.Qty) as [Total QTY], SUM(od.Final_Price) as [Total Sales], '0'
    FROM Order_Main O, Order_Details OD, Clients C, Stones_Inventory I, Suppliers S
    WHERE I.S_ID = S.ID AND I.ID = od.Stock_ID AND C.ID = O.C_ID AND OD.Entry_Date = O.O_Date
      AND Od.Inventory_Type = 'Stones'
      AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY I.Category";

            // Continue with the UNION query
            query += `
    UNION ALL
    SELECT I.Category, SUM(ord.Qty), SUM(ord.Final_Price) * (-1), '0'
    FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr, Inventory I, Suppliers S
    WHERE I.S_ID = S.ID AND I.ID = od.Stock_ID AND ord.delete_Flag = '0' AND orr.return_number = ord.return_number
      AND Od.Inventory_Type = 'Stones'
      AND C.ID = O.C_ID
      AND ord.OD_ID = od.ID
      AND ord.Delete_Flag = '0'
      AND OD.Entry_Date = O.O_Date
      AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse !== "") {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY I.Category";

            // Continue with the final set of queries
            query += `
    UNION ALL
    SELECT Od.Inventory_Type, SUM(od.Qty) as [Total], SUM(od.Final_Price) as [Total Sales], '0' as [Equiv Weight]
    FROM Order_Main O, Order_Details OD, Clients C
    WHERE C.ID = O.C_ID AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
      AND OD.Inventory_Type = 'SERVICE'
      AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY Od.Inventory_Type";

            query += `
    UNION ALL
    SELECT Od.Inventory_Type, SUM(ord.Qty), SUM(ord.Final_Price) * (-1), '0'
    FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr
    WHERE ord.delete_Flag = '0' AND orr.return_number = ord.return_number AND C.ID = O.C_ID
      AND ord.OD_ID = od.ID AND ord.Delete_Flag = '0' AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
      AND OD.Inventory_Type = 'Service'
      AND orr.Invoice_number = O.I_ID AND ord.Entry_Date = orr.Entry_Date AND OD.Entry_Date = O.O_Date
      AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY Od.Inventory_Type";

            const result = await db.query(query);
            // console.log("result", result)
            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date =  moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");;
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        } else if (Inventory_Type === "services") {
            // Your SQL query
            query = `
             SELECT Od.Inventory_Type, SUM(od.Qty) as [Total], SUM(od.Final_Price) as [Total Sales], '0' as [Equiv Weight]
             FROM Order_Main O, Order_Details OD, Clients C
             WHERE C.ID = O.C_ID AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
               AND OD.Inventory_Type = 'SERVICE'
               AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
               AND od.delete_Flag = '0'`;

            // Check if CB_Warehouse.Text is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            // Continue with the second query
            query += `
             GROUP BY Od.Inventory_Type
         
             UNION ALL
         
             SELECT Od.Inventory_Type, SUM(ord.Qty), SUM(ord.Final_Price) * (-1), '0'
             FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr
             WHERE ord.delete_Flag = '0' AND orr.return_number = ord.return_number AND C.ID = O.C_ID
               AND ord.OD_ID = od.ID AND ord.Delete_Flag = '0' AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
               AND OD.Inventory_Type = 'Service'
               AND orr.Invoice_number = O.I_ID
               AND ord.Entry_Date = orr.Entry_Date
               AND OD.Entry_Date = O.O_Date
               AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
               AND od.delete_Flag = '0'`;

            // Check if CB_Warehouse.Text is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            // Continue with the second query
            query += " GROUP BY Od.Inventory_Type";

            const result = await db.query(query);
            // console.log("result", result)
            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date =  moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");;
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        } else if (Inventory_Type === "gold") {
            // Your SQL query
            let query = `
    SELECT I.Category, SUM(od.Qty) as [Total QTY], SUM(od.Final_Price) as [Total Sales],
                SUM(CASE od.Stock_Type
      WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      ELSE 0
    END) as [Equiv Weight]
    FROM Order_Main O, Order_Details OD, Clients C, Inventory I, Suppliers S
    WHERE I.S_ID = S.ID AND I.ID = od.Stock_ID AND C.ID = O.C_ID AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
      AND Od.Inventory_Type <> 'Stones'
      AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0' `;

            // Check if CB_Warehouse.Text is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            // query += ' GROUP BY I.Category';

            // Continue with the second query
            query += `
            GROUP BY I.Category
      UNION ALL 
      
      SELECT I.Category, SUM(ord.Qty), SUM(ord.Final_Price) * (-1),
                SUM(CASE od.Stock_Type
      WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      ELSE 0
    END) * (-1)
    FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr, Inventory I, Suppliers S
    WHERE I.S_ID = S.ID AND I.ID = od.Stock_ID AND ord.delete_Flag = '0' AND orr.return_number = ord.return_number
      AND C.ID = O.C_ID AND ord.OD_ID = od.ID AND ord.Delete_Flag = '0' AND OD.Entry_Date = O.O_Date
      AND O.O_ID = OD.O_ID AND Od.Inventory_Type <> 'Stones'
      AND orr.Invoice_number = O.I_ID
      AND ord.Entry_Date = orr.Entry_Date
      AND OD.Entry_Date = O.O_Date
      AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if CB_Warehouse.Text is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY I.Category";

            const result = await db.query(query);
            // console.log("result", result)

            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date =  moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");;
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        } else if (Inventory_Type === "gems") {
            // Your SQL query
            let query = `
    SELECT I.Category, SUM(od.Qty) as [Total QTY], SUM(od.Final_Price) as [Total Sales]
    FROM Order_Main O, Order_Details OD, Clients C, Stones_Inventory I, Suppliers S
    WHERE I.S_ID = S.ID AND I.ID = od.Stock_ID AND C.ID = O.C_ID AND OD.Entry_Date = O.O_Date
      AND Od.Inventory_Type = 'Stones'
      AND O.O_ID = OD.O_ID
      AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if CB_Warehouse.Text is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY I.Category";

            // Continue with the second query
            query += `
    UNION ALL
    SELECT I.Category, SUM(ord.Qty), SUM(ord.Final_Price) * (-1)
    FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr, Inventory I, Suppliers S
    WHERE I.S_ID = S.ID AND I.ID = od.Stock_ID AND ord.delete_Flag = '0' AND orr.return_number = ord.return_number
      AND Od.Inventory_Type = 'Stones'
      AND C.ID = O.C_ID
      AND ord.OD_ID = od.ID
      AND ord.Delete_Flag = '0'
      AND OD.Entry_Date = O.O_Date
      AND O.O_ID = OD.O_ID
      AND orr.Invoice_number = O.I_ID
      AND ord.Entry_Date = orr.Entry_Date
      AND OD.Entry_Date = O.O_Date
      AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if CB_Warehouse.Text is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY I.Category";

            const result = await db.query(query);
            // console.log("result", result)

            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date =  moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");;
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        }

        res.status(200).json({records: flatArray});
    } catch (error) {
        res.status(200).json({message: error.message});
    }
};

const getSalesPerSource = async (req, res, next) => {
    try {
        const base64String = req.header("Information");
        console.log(base64String, "String from header");
        // console.log(token)
        const decodedString = Buffer.from(base64String, "base64").toString("utf-8");

        const dbConfig = JSON.parse(decodedString);

        const flatArray = [];

        const {Warehouse, Inventory_Type, fromDate, toDate} = req.body;

        console.log("reqbody", req.body);

        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);
        let query = "";

        if (Inventory_Type === "all") {
            // Your SQL queries
            let query = `
    SELECT O.Source, SUM(od.Qty) AS[Total], SUM(od.Final_Price) AS[Total Sales],
                SUM(CASE od.Stock_Type
      WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      ELSE '0'
    END) AS[Equiv Weight]
                FROM Order_Main O, Order_Details OD, Clients C, Inventory I, Suppliers S
    WHERE I.S_ID = S.ID AND I.ID = od.Stock_ID AND C.ID = O.C_ID AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
      AND OD.Inventory_Type <> 'Stones'
      AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY O.Source";

            // Continue with the UNION query
            query += `
    UNION ALL
    SELECT O.Source, SUM(ord.Qty), SUM(ord.Final_Price) * (-1),
                SUM(CASE od.Stock_Type
      WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
      ELSE '0'
    END) * (-1)
    FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr, Inventory I, Suppliers S
    WHERE I.S_ID = S.ID AND I.ID = od.Stock_ID AND ord.delete_Flag = '0' AND orr.return_number = ord.return_number
      AND C.ID = O.C_ID AND ord.OD_ID = od.ID AND ord.Delete_Flag = '0' AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
      AND OD.Inventory_Type <> 'Stones'
      AND orr.Invoice_number = O.I_ID AND ord.Entry_Date = orr.Entry_Date AND OD.Entry_Date = O.O_Date
      AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY O.Source";

            // Continue with the next UNION query
            query += `
    UNION ALL
    SELECT O.Source, SUM(od.Qty) AS[Total], SUM(od.Final_Price) AS[Total Sales], '0' AS[Equiv Weight]
                FROM Order_Main O, Order_Details OD, Clients C
    WHERE C.ID = O.C_ID AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
      AND OD.Inventory_Type = 'SERVICE'
      AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY O.Source";

            // Continue with the final UNION query
            query += `
    UNION ALL
    SELECT O.Source, SUM(ord.Qty), SUM(ord.Final_Price) * (-1), '0'
    FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr
    WHERE ord.delete_Flag = '0' AND orr.return_number = ord.return_number AND C.ID = O.C_ID
      AND ord.OD_ID = od.ID AND ord.Delete_Flag = '0' AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
      AND OD.Inventory_Type = 'Service'
      AND orr.Invoice_number = O.I_ID AND ord.Entry_Date = orr.Entry_Date AND OD.Entry_Date = O.O_Date
      AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY O.Source";

            query += `
  UNION ALL
  SELECT O.Source, SUM(od.Qty) AS[Total], SUM(od.Final_Price) AS[Total Sales], '0' AS[Equiv Weight]
                FROM Order_Main O, Order_Details OD, Clients C, Stones_Inventory I, Suppliers S
  WHERE I.S_ID = S.ID AND I.ID = od.Stock_ID AND C.ID = O.C_ID
    AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
    AND OD.Inventory_Type = 'Stones'
    AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
    AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY O.Source";

            // Continue with the last UNION query
            query += `
  UNION ALL
  SELECT O.Source, SUM(ord.Qty), SUM(ord.Final_Price) * (-1), '0'
  FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr, Stones_Inventory I, Suppliers S
  WHERE I.S_ID = S.ID AND I.ID = od.Stock_ID AND ord.delete_Flag = '0' AND orr.return_number = ord.return_number
    AND C.ID = O.C_ID AND ord.OD_ID = od.ID AND ord.Delete_Flag = '0' AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
    AND OD.Inventory_Type = 'Stones'
    AND orr.Invoice_number = O.I_ID AND ord.Entry_Date = orr.Entry_Date AND OD.Entry_Date = O.O_Date
    AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
    AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY O.Source";

            const result = await db.query(query);
            // console.log("result", result)

            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date =  moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");;
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        } else if (Inventory_Type === "services") {
            // Your SQL queries
            query = `
    SELECT O.Source, SUM(od.Qty) as [Total], SUM(od.Final_Price) as [Total Sales], '0' as [Equiv Weight]
    FROM Order_Main O, Order_Details OD, Clients C
    WHERE C.ID = O.C_ID AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
      AND OD.Inventory_Type = 'SERVICE'
      AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY O.Source";

            // Continue with the UNION query
            query += `
    UNION ALL
    SELECT O.Source, SUM(ord.Qty), SUM(ord.Final_Price) * (-1), '0'
    FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr
    WHERE ord.delete_Flag = '0' AND orr.return_number = ord.return_number AND C.ID = O.C_ID
      AND ord.OD_ID = od.ID AND ord.Delete_Flag = '0' AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
      AND OD.Inventory_Type = 'Service'
      AND orr.Invoice_number = O.I_ID AND ord.Entry_Date = orr.Entry_Date AND OD.Entry_Date = O.O_Date
      AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY O.Source";

            const result = await db.query(query);
            // console.log("result", result)

            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date =  moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");;
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        } else if (Inventory_Type === "gems") {
            // Your SQL queries
            let query = `
    SELECT O.Source, SUM(od.Qty) AS[Total], SUM(od.Final_Price) AS[Total Sales]
                FROM Order_Main O, Order_Details OD, Clients C, Stones_Inventory I, Suppliers S
    WHERE I.S_ID = S.ID AND I.ID = od.Stock_ID AND C.ID = O.C_ID AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
      AND OD.Inventory_Type = 'Stones'
      AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY O.Source";

            // Continue with the UNION query
            query += `
    UNION ALL
    SELECT O.Source, SUM(ord.Qty), SUM(ord.Final_Price) * (-1)
    FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr, Stones_Inventory I, Suppliers S
    WHERE I.S_ID = S.ID AND I.ID = od.Stock_ID AND ord.delete_Flag = '0' AND orr.return_number = ord.return_number
      AND C.ID = O.C_ID AND ord.OD_ID = od.ID AND ord.Delete_Flag = '0' AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
      AND OD.Inventory_Type = 'Stones'
      AND orr.Invoice_number = O.I_ID AND ord.Entry_Date = orr.Entry_Date AND OD.Entry_Date = O.O_Date
      AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY O.Source";

            const result = await db.query(query);
            // console.log("result", result)

            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date =  moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");;
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        } else if (Inventory_Type === "gold") {
            // Your SQL queries
            let query = `
    SELECT O.Source, SUM(od.Qty) AS[Total], SUM(od.Final_Price) AS[Total Sales],
                SUM(CASE od.Stock_Type
        WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
        WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
        WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
        WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
        WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
        ELSE 0
    END) AS[Equiv Weight]
                FROM Order_Main O, Order_Details OD, Clients C, Inventory I, Suppliers S
    WHERE I.S_ID = S.ID AND I.ID = od.Stock_ID AND C.ID = O.C_ID AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
      AND OD.Inventory_Type <> 'Stones'
      AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY O.Source";

            // Continue with the UNION query
            query += `
    UNION ALL
    SELECT O.Source, SUM(ord.Qty), SUM(ord.Final_Price) * (-1),
                SUM(CASE od.Stock_Type
        WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
        WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
        WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
        WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
        WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
        ELSE 0
    END) * (-1)
    FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr, Inventory I, Suppliers S
    WHERE I.S_ID = S.ID AND I.ID = od.Stock_ID AND ord.delete_Flag = '0' AND orr.return_number = ord.return_number
      AND C.ID = O.C_ID AND ord.OD_ID = od.ID AND ord.Delete_Flag = '0' AND OD.Entry_Date = O.O_Date AND O.O_ID = OD.O_ID
      AND OD.Inventory_Type <> 'Stones'
      AND orr.Invoice_number = O.I_ID AND ord.Entry_Date = orr.Entry_Date AND OD.Entry_Date = O.O_Date
      AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY O.Source";

            const result = await db.query(query);
            // console.log("result", result)

            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date =  moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");;
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        }

        res.status(200).json({records: flatArray});
    } catch (error) {
        res.status(500).json({message: error.message});
    }
};

const getSalesPerSupplier = async (req, res, next) => {
    try {
        const base64String = req.header("Information");
        console.log(base64String, "String from header");
        // console.log(token)
        const decodedString = Buffer.from(base64String, "base64").toString("utf-8");

        const dbConfig = JSON.parse(decodedString);

        const flatArray = [];

        const {Warehouse, Inventory_Type, fromDate, toDate} = req.body;

        console.log("reqbody", req.body);

        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);
        let query = "";

        if (Inventory_Type === "gold") {
            let query = `
    SELECT 
      S.Name,
                SUM(od.Qty) AS[Total],
                SUM(od.Final_Price) AS[Total Sales],
                SUM(CASE 
        WHEN od.item_type = 'Piece' THEN(od.Cost_price * od.qty) 
        ELSE od.cost_price 
      END) AS[Total Cost],
                SUM(CASE 
        WHEN od.Stock_Type = '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
        WHEN od.Stock_Type = '9K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_9K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
        WHEN od.Stock_Type = '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
        WHEN od.Stock_Type = '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
        WHEN od.Stock_Type = '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
        WHEN od.Stock_Type = '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
        ELSE 0 
      END) AS[Equiv Weight]
                FROM 
      Order_Main O,
                Order_Details OD,
                Clients C,
                Inventory I,
                Suppliers S
    WHERE 
      I.S_ID = S.ID 
      AND I.ID = od.Stock_ID 
      AND C.ID = O.C_ID 
      AND OD.Entry_Date = O.O_Date 
      AND O.O_ID = OD.O_ID  
      AND OD.Inventory_Type <> 'Stones'
      AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY S.Name";

            // Continue with the UNION query
            query += `
    UNION ALL
    SELECT 
      S.Name,
                SUM(ord.Qty),
                SUM(ord.Final_Price) * (-1),
                SUM(ord.total_Cost) * (-1),
                SUM(CASE 
        WHEN od.Stock_Type = '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
        WHEN od.Stock_Type = '9K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_9K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
        WHEN od.Stock_Type = '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
        WHEN od.Stock_Type = '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
        WHEN od.Stock_Type = '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
        WHEN od.Stock_Type = '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
        ELSE 0 
      END) * (-1)
    FROM 
      Order_Main O,
                Order_Details OD,
                ORder_return_details ord,
                Clients C,
                Order_Return Orr,
                Inventory I,
                Suppliers S
    WHERE 
      I.S_ID = S.ID 
      AND I.ID = od.Stock_ID 
      AND ord.delete_Flag = '0' 
      AND orr.return_number = ord.return_number 
      AND C.ID = O.C_ID
      AND ord.OD_ID = od.ID 
      AND ord.Delete_Flag = '0' 
      AND OD.Entry_Date = O.O_Date 
      AND O.O_ID = OD.O_ID
      AND OD.Inventory_Type <> 'Stones'
      AND orr.Invoice_number = O.I_ID 
      AND ord.Entry_Date = orr.Entry_Date 
      AND OD.Entry_Date = O.O_Date 
      AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY S.Name";

            const result = await db.query(query);
            // console.log("result", result)

            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date =  moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");;
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        } else if (Inventory_Type === "gems") {
            let query = `
    SELECT 
      S.Name,
                SUM(od.Qty) AS[Total],
                SUM(od.Final_Price) AS[Total Sales],
                SUM(od.cost_price) AS[Total Cost]
                FROM 
      Order_Main O,
                Order_Details OD,
                Clients C,
                Stones_Inventory I,
                Suppliers S
    WHERE 
      I.S_ID = S.ID 
      AND I.ID = od.Stock_ID 
      AND C.ID = O.C_ID 
      AND OD.Entry_Date = O.O_Date 
      AND O.O_ID = OD.O_ID  
      AND OD.Inventory_Type = 'Stones'
      AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY S.Name";

            // Continue with the UNION query
            query += `
    UNION ALL
    SELECT 
      S.Name,
                SUM(ord.Qty),
                SUM(ord.Final_Price) * (-1),
                SUM(ord.total_Cost) * (-1)
    FROM 
      Order_Main O,
                Order_Details OD,
                ORder_return_details ord,
                Clients C,
                Order_Return Orr,
                Stones_Inventory I,
                Suppliers S
    WHERE 
      I.S_ID = S.ID 
      AND I.ID = od.Stock_ID 
      AND ord.delete_Flag = '0' 
      AND orr.return_number = ord.return_number 
      AND C.ID = O.C_ID
      AND ord.OD_ID = od.ID 
      AND ord.Delete_Flag = '0' 
      AND OD.Entry_Date = O.O_Date 
      AND O.O_ID = OD.O_ID
      AND OD.Inventory_Type = 'Stones'
      AND orr.Invoice_number = O.I_ID 
      AND ord.Entry_Date = orr.Entry_Date 
      AND OD.Entry_Date = O.O_Date 
      AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
      AND od.delete_Flag = '0'`;

            // Check if Warehouse is not empty and add it to the query if needed
            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += " GROUP BY S.Name";

            const result = await db.query(query);
            // console.log("result", result)

            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date =  moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");;
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        }

        // For all, services and diamonds
        else {
            query = `
            SELECT S.Name,
                SUM(od.Qty) AS "Total",
                SUM(od.Final_Price) AS "Total Sales",
                SUM(CASE od.Stock_Type 
                       WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       ELSE 0
                   END) AS "Equiv Weight",
                SUM(CASE 
                       WHEN od.item_type = 'Piece' THEN(od.Cost_price * od.qty) 
                       ELSE od.cost_price
                   END) AS "Total Cost"
            FROM Order_Main O, Order_Details OD, Clients C, Inventory I, Suppliers S
            WHERE I.S_ID = S.ID 
                  AND I.ID = od.Stock_ID 
                  AND C.ID = O.C_ID 
                  AND OD.Entry_Date = O.O_Date 
                  AND O.O_ID = OD.O_ID 
                  AND OD.Inventory_Type <> 'Stones'
                  AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
                  AND od.delete_Flag = '0'`;

            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += `
            GROUP BY S.Name
        
            UNION ALL
        
            SELECT S.Name,
                SUM(ord.Qty),
                SUM(ord.Final_Price) * (-1),
                SUM(CASE od.Stock_Type 
                       WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       ELSE 0
                   END) * (-1) AS "Equiv Weight",
                SUM(ord.total_Cost) * (-1)
            FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr, Inventory I, Suppliers S
            WHERE I.S_ID = S.ID 
                  AND I.ID = od.Stock_ID 
                  AND ord.delete_Flag = '0' 
                  AND orr.return_number = ord.return_number 
                  AND C.ID = O.C_ID 
                  AND ord.OD_ID = od.ID 
                  AND ord.Delete_Flag = '0' 
                  AND OD.Entry_Date = O.O_Date 
                  AND O.O_ID = OD.O_ID 
                  AND OD.Inventory_Type <> 'Stones'
                  AND orr.Invoice_number = O.I_ID 
                  AND ord.Entry_Date = orr.Entry_Date 
                  AND OD.Entry_Date = O.O_Date 
                  AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
                  AND od.delete_Flag = '0'`;

            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += `
            GROUP BY S.Name
        
            UNION ALL
        
            SELECT S.Name,
                SUM(od.Qty) AS "Total",
                SUM(od.Final_Price) AS "Total Sales",
                SUM(CASE od.Stock_Type 
                       WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       ELSE 0
                   END) AS "Equiv Weight",
                SUM(od.cost_price)
            FROM Order_Main O, Order_Details OD, Clients C, Stones_Inventory I, Suppliers S
            WHERE I.S_ID = S.ID 
                  AND I.ID = od.Stock_ID 
                  AND C.ID = O.C_ID 
                  AND OD.Entry_Date = O.O_Date 
                  AND O.O_ID = OD.O_ID 
                  AND OD.Inventory_Type = 'Stones'
                  AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
                  AND od.delete_Flag = '0'`;

            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += `
            GROUP BY S.Name
        
            UNION ALL
        
            SELECT S.Name,
                SUM(ord.Qty),
                SUM(ord.Final_Price) * (-1),
                SUM(CASE od.Stock_Type 
                       WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type})
                       ELSE 0
                   END) * (-1) AS "Equiv Weight",
                SUM(ord.total_Cost) * (-1)
            FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr, Stones_Inventory I, Suppliers S
            WHERE I.S_ID = S.ID 
                  AND I.ID = od.Stock_ID 
                  AND ord.delete_Flag = '0' 
                  AND orr.return_number = ord.return_number 
                  AND C.ID = O.C_ID 
                  AND ord.OD_ID = od.ID 
                  AND ord.Delete_Flag = '0' 
                  AND OD.Entry_Date = O.O_Date 
                  AND O.O_ID = OD.O_ID 
                  AND OD.Inventory_Type = 'Stones'
                  AND orr.Invoice_number = O.I_ID 
                  AND ord.Entry_Date = orr.Entry_Date 
                  AND OD.Entry_Date = O.O_Date 
                  AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
                  AND od.delete_Flag = '0'`;

            if (Warehouse) {
                query += ` AND od.warehouse = '${Warehouse}'`;
            }

            query += `
            GROUP BY S.Name`;

            const result = await executeQuery(query, db);

            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date =  moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");;
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        }

        res.status(200).json({records: flatArray});
    } catch (error) {
        res.status(500).json({message: error.message});
    }
};

const getSalesReport2 = async (req, res, next) => {
    try {
        const base64String = req.header("Information");
        console.log(base64String, "String from header");
        // console.log(token)
        const decodedString = Buffer.from(base64String, "base64").toString("utf-8");

        const dbConfig = JSON.parse(decodedString);

        const flatArray = [];

        const {
            Warehouse,
            Collection,
            External_Ref_Number,
            barcode,
            Inventory_Type,
            exludeOthers,
            Model,
            allDates,
            fromDate,
            toDate,
            CT_ID,
            S_ID,
            Source,
            description,
            withImagesFlag,
            openOrdersFlag,
            T_Invoice_Number,
        } = req.body;

        console.log("reqbody", req.body);

        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

        if (Inventory_Type === "services") {
            let sql = `SELECT
        Od.Barcode,
                C.Name,
                o.I_ID as [Inv/ Ret#],
                O.O_Date as [Date],
                'SERVICE' as [Category],
                od.Qty,
                od.Final_Price,
                od.Cost_price * od.qty as [Cost],
                '0' as [Weight 18K]`;

            if (withImagesFlag) {
                sql += `,
                CAST(0x424d42000000000000003e0000002800000001000000010000000100010000000000040000000000000000000000000000000000000000000000ffffff008000000000 as varbinary(max)) as [Image]
    `;
            }

            sql += ` FROM Order_Main O, Order_Details OD, Clients C WHERE C.ID = O.C_ID
        AND OD.Entry_Date = O.O_Date
        AND O.O_ID = OD.O_ID
        AND od.Inventory_Type = 'SERVICE'
        AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
        AND od.delete_Flag = '0'`;

            if (description) {
                sql += ` AND od.description LIKE '%${description}%'`;
            }

            if (Warehouse) {
                sql += ` AND od.Warehouse = '${Warehouse}'`;
            }

            if (T_Invoice_Number) {
                sql += ` AND o.I_ID = '${T_Invoice_Number}'`;
            }

            sql += ` UNION ALL SELECT
        Od.Barcode,
                C.Name,
                ord.Return_Number,
                Orr.Entry_Date as [Date],
                'SERVICE',
                ord.qty * (-1),
                ord.Final_Price * (-1),
                ord.total_Cost * (-1),
                '0' as [Weight 18k]`;

            if (withImagesFlag) {
                sql += `,
                CAST(0x424d42000000000000003e0000002800000001000000010000000100010000000000040000000000000000000000000000000000000000000000ffffff008000000000 as varbinary(max)) as [Image]
    `;
            }

            sql += ` FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr
        WHERE ord.delete_Flag = '0'
        AND orr.return_number = ord.return_number
        AND C.ID = O.C_ID
        AND ord.OD_ID = od.ID
        AND ord.Delete_Flag = '0'
        AND OD.Entry_Date = O.O_Date
        AND O.O_ID = OD.O_ID
        AND od.Inventory_Type = 'SERVICE'
        AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
        AND od.delete_Flag = '0'`;

            if (T_Invoice_Number) {
                sql += ` AND ord.Return_Number = '${T_Invoice_Number}'`;
            }

            if (description) {
                sql += ` AND od.description LIKE '%${description}%'`;
            }

            if (Warehouse) {
                sql += ` AND ord.Warehouse = '${Warehouse}'`;
            }

            const result = await executeQuery(sql, db);

            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date =  moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");;
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        } else if (Inventory_Type === "gold") {
            let sql = `SELECT
        Od.Barcode,
                C.Name,
                o.I_ID as [Inv/ Ret#],
                O.O_Date as [Date],
                I.Category,
                od.Qty,
                od.Final_Price,
                CASE WHEN od.item_type = 'Piece' THEN(od.Cost_price * od.qty) ELSE od.cost_price END AS[Cost],
                CASE od.Stock_Type
            WHEN '9K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_9K_Value} / 750)
            WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / 750)
            WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / 750)
            WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / 750)
            WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / 750)
            WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / 750)
            ELSE '0'
        END AS[Weight 18K],
                External_Ref_Number as [External Ref#],
                C.Mobile`;

            if (withImagesFlag) {
                sql += `,
                I.Image_DB`;
            }

            sql += ` FROM Order_Main O, Order_Details OD, Clients C, Inventory I WHERE I.ID = od.Stock_ID
        AND C.ID = O.C_ID
        AND OD.Entry_Date = O.O_Date
        AND O.O_ID = OD.O_ID
        AND od.Inventory_Type <> 'Stones'
        AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
        AND od.delete_Flag = '0'`;

            if (barcode) {
                sql += ` AND od.barcode = '${barcode}'`;
            }

            if (T_Invoice_Number) {
                sql += ` AND o.I_ID = '${T_Invoice_Number}'`;
            }

            if (Model) {
                sql += ` AND I.Model LIKE '%${Model}%'`;
            }

            if (CT_ID) {
                sql += ` AND od.CT_ID = '${CT_ID}'`;
            }

            if (S_ID) {
                sql += ` AND od.S_ID = '${S_ID}'`;
            }

            if (Collection) {
                sql += ` AND I.Collection = '${Collection}'`;
            }

            if (description) {
                sql += ` AND od.description LIKE '%${description}%'`;
            }

            if (Warehouse) {
                sql += ` AND od.Warehouse = '${Warehouse}'`;
            }

            sql += ` UNION ALL SELECT
        Od.Barcode,
                C.Name,
                ord.Return_Number,
                Orr.Entry_Date as [Date],
                I.Category,
                ord.qty * (-1),
                ord.Final_Price * (-1),
                ord.total_Cost * (-1),
                (CASE od.Stock_Type
            WHEN '9K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_9K_Value} / 750)
            WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / 750)
            WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / 750)
            WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / 750)
            WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / 750)
            WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / 750)
            ELSE '0'
        END) * (-1) AS[Weight18K],
                I.External_Ref_Number as [External Ref#],
            C.Mobile`;

            if (withImagesFlag) {
                sql += `,
                I.Image_DB`;
            }

            sql += ` FROM Order_Main O, Order_Details OD, ORder_return_details ord, Clients C, Order_Return Orr, Inventory I
        WHERE I.ID = od.Stock_ID
        AND ord.OD_ID = od.ID
        AND ord.Entry_Date = orr.Entry_Date
        AND ord.delete_Flag = '0'
        AND orr.return_number = ord.return_number
        AND C.ID = O.C_ID
        AND ord.OD_ID = od.ID
        AND ord.Delete_Flag = '0'
        AND OD.Entry_Date = O.O_Date
        AND O.O_ID = OD.O_ID
        AND od.Inventory_Type <> 'Stones'
        AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'
        AND od.delete_Flag = '0'`;

            if (barcode) {
                sql += ` AND od.barcode = '${barcode}'`;
            }

            if (CT_ID) {
                sql += ` AND od.CT_ID = '${CT_ID}'`;
            }

            if (T_Invoice_Number) {
                sql += ` AND ord.Return_Number = '${T_Invoice_Number}'`;
            }

            if (Collection) {
                sql += ` AND I.Collection = '${Collection}'`;
            }

            if (Model) {
                sql += ` AND I.Model LIKE '%${Model}%'`;
            }

            if (S_ID) {
                sql += ` AND od.S_ID = '${S_ID}'`;
            }

            if (description) {
                sql += ` AND od.description LIKE '%${description}%'`;
            }

            if (Warehouse) {
                sql += ` AND ord.Warehouse = '${Warehouse}'`;
            }

            const result = await executeQuery(sql, db);

            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date =  moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");;
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        } else if (Inventory_Type === "gems") {
            let sql = `
            SELECT
            Od.Barcode,
                C.Name,
                o.I_ID as [Inv/ Ret#],
            O.O_Date as [Date],
                I.Category,
                od.Qty,
                od.Final_Price,
                od.cost_price
            FROM 
        Order_Main O,
                Order_Details OD,
                    Clients C,
                        Stones_Inventory I
            WHERE
            I.ID = od.Stock_ID 
        AND C.ID = O.C_ID 
        AND OD.Entry_Date = O.O_Date 
        AND O.O_ID = OD.O_ID 
        AND od.Inventory_Type = 'Stones'
        AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'  
        AND od.delete_Flag = '0'`;

            if (barcode) {
                sql += ` AND od.barcode = '${barcode}' `;
            }

            if (CT_ID) {
                sql += ` AND od.CT_ID = '${CT_ID}' `;
            }

            if (T_Invoice_Number) {
                sql += ` AND o.I_ID = '${T_Invoice_Number}' `;
            }

            if (S_ID) {
                sql += ` AND od.S_ID = '${S_ID}' `;
            }

            if (description) {
                sql += ` AND od.description LIKE '%${description}%' `;
            }

            if (Warehouse) {
                sql += ` AND od.Warehouse = '${Warehouse}' `;
            }

            sql += `
    UNION ALL

            SELECT
            Od.Barcode,
                C.Name,
                ord.Return_Number,
                Orr.Entry_Date as [Date],
                I.Category,
                ord.qty * (-1),
                ord.Final_Price * (-1),
                ord.total_Cost * (-1)
            FROM 
        Order_Main O,
                Order_Details OD,
                    ORder_return_details ord,
                        Clients C,
                            Order_Return Orr,
                                Stones_Inventory I
            WHERE
            I.ID = od.Stock_ID 
        AND ord.delete_Flag = '0' 
        AND orr.return_number = ord.return_number 
        AND C.ID = O.C_ID 
        AND ord.OD_ID = od.ID 
        AND ord.Delete_Flag = '0' 
        AND OD.Entry_Date = O.O_Date 
        AND O.O_ID = OD.O_ID  
        AND od.Inventory_Type = 'Stones'
        AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}' 
        AND od.delete_Flag = '0'`;

            if (barcode) {
                sql += ` AND od.barcode = '${barcode}' `;
            }

            if (CT_ID) {
                sql += ` AND od.CT_ID = '${CT_ID}' `;
            }

            if (T_Invoice_Number) {
                sql += ` AND ord.Return_Number = '${T_Invoice_Number}' `;
            }

            if (S_ID) {
                sql += ` AND od.S_ID = '${S_ID}' `;
            }

            if (description) {
                sql += ` AND od.description LIKE '%${description}%' `;
            }

            if (Warehouse) {
                sql += ` AND ord.Warehouse = '${Warehouse}' `;
            }

            const result = await executeQuery(sql, db);

            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date = moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        } else {
            let sql = `
            SELECT
            Od.Barcode,
                C.Name,
                o.I_ID as [Inv/ Ret#],
            O.O_Date as [Date],
                I.Category,
                od.Qty,
                od.Final_Price,
                CASE 
            WHEN od.item_type = 'Piece' THEN(od.Cost_price * od.qty) 
            ELSE od.cost_price
            END as [Cost],
                CASE od.Stock_Type 
            WHEN '9K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_9K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
            WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
            WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
            WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
            WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
            WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
            ELSE '0'
            END as [Weight 18K],
                I.External_Ref_Number as [External Ref#],
            C.Mobile`;

            if (withImagesFlag) {
                sql += `
                , I.Image_DB`;
            }

            sql += ` FROM 
        Order_Main O,
                Order_Details OD,
                    Clients C,
                        Inventory I
            WHERE
            I.ID = od.Stock_ID 
        AND C.ID = O.C_ID 
        AND OD.Entry_Date = O.O_Date 
        AND O.O_ID = OD.O_ID 
        AND od.Inventory_Type <> 'Stones'
        AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'  
        AND od.delete_Flag = '0'`;

            if (barcode) {
                sql += ` 
    AND od.barcode = '${barcode}'`;
            }

            if (T_Invoice_Number) {
                sql += ` 
        AND o.I_ID = '${T_Invoice_Number}'`;
            }

            if (CT_ID) {
                sql += ` 
    AND od.CT_ID = '${CT_ID}'`;
            }

            if (S_ID) {
                sql += ` 
    AND od.S_ID = '${S_ID}'`;
            }

            if (description) {
                sql += ` 
    AND od.description LIKE '%${description}%'`;
            }

            if (Warehouse) {
                sql += ` 
    AND od.Warehouse = '${Warehouse}'`;
            }

            sql += `
    UNION ALL

            SELECT
            Od.Barcode,
                C.Name,
                ord.Return_Number,
                Orr.Entry_Date as [Date],
                I.Category,
                ord.qty * (-1),
                ord.Final_Price * (-1),
                ord.total_Cost * (-1),
                (CASE od.Stock_Type 
            WHEN '9K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_9K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
            WHEN '18K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
            WHEN '14K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_14K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
            WHEN '21K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_21K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
            WHEN '22K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_22K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
            WHEN '24K' THEN(od.Weight_Gold * ${Frm_Main.Stock_Type_24K_Value} / ${Frm_Main.Main_Gold_Fund_Type}) 
            ELSE '0'
            END 
        ) * (-1) as [Weight18k],
    I.External_Ref_Number as [External Ref#],
C.Mobile`;

            if (withImagesFlag) {
                sql += `  , I.Image_DB`;
            }

            sql += ` FROM 
        Order_Main O,
    Order_Details OD,
        ORder_return_details ord,
            Clients C,
                Order_Return Orr,
                    Inventory I
WHERE
I.ID = od.Stock_ID 
        AND ord.delete_Flag = '0' 
        AND orr.return_number = ord.return_number 
        AND C.ID = O.C_ID 
        AND ord.OD_ID = od.ID 
        AND ord.Delete_Flag = '0' 
        AND OD.Entry_Date = O.O_Date 
        AND O.O_ID = OD.O_ID  
        AND od.Inventory_Type = 'Stones'
        AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}' 
        AND od.delete_Flag = '0'`;

            if (barcode) {
                sql += ` 
    AND od.barcode = '${barcode}'`;
            }

            if (T_Invoice_Number) {
                sql += ` 
        AND o.I_ID = '${T_Invoice_Number}'`;
            }

            if (CT_ID) {
                sql += ` 
    AND od.CT_ID = '${CT_ID}'`;
            }

            if (S_ID) {
                sql += ` 
    AND od.S_ID = '${S_ID}'`;
            }

            if (description) {
                sql += ` 
    AND od.description LIKE '%${description}%'`;
            }

            if (Warehouse) {
                sql += ` 
    AND od.Warehouse = '${Warehouse}'`;
            }

            // Continue building the SQL statement for other cases...

            sql += `

    UNION ALL

SELECT
Od.Barcode,
    C.Name,
    o.I_ID as [Inv/ Ret#],
O.O_Date as [Date],
    'SERVICE' as [Category],
    od.Qty,
    od.Final_Price,
    od.Cost_price * od.qty as [Cost],
    '0' as [Weight 18K],
    '',
    C.Mobile`;

            if (withImagesFlag) {
                sql += `,
    CAST(0x424d42000000000000003e0000002800000001000000010000000100010000000000040000000000000000000000000000000000000000000000ffffff008000000000 as varbinary(max)) as [Image]`;
            }

            sql += `

FROM 
        Order_Main O,
    Order_Details OD,
        Clients C
WHERE
C.ID = O.C_ID 
        AND OD.Entry_Date = O.O_Date 
        AND O.O_ID = OD.O_ID 
        AND od.Inventory_Type = 'SERVICE'
        AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'  
        AND od.delete_Flag = '0'`;

            if (barcode) {
                sql += ` 
    AND od.barcode = '${barcode}'`;
            }

            if (T_Invoice_Number) {
                sql += ` 
        AND o.I_ID = '${T_Invoice_Number}'`;
            }

            if (CT_ID) {
                sql += ` 
    AND od.CT_ID = '${CT_ID}'`;
            }

            if (S_ID) {
                sql += ` 
    AND od.S_ID = '${S_ID}'`;
            }

            if (description) {
                sql += ` 
    AND od.description LIKE '%${description}%'`;
            }

            if (Warehouse) {
                sql += ` 
    AND od.Warehouse = '${Warehouse}'`;
            }

            sql += `

    UNION ALL

SELECT
Od.Barcode,
    C.Name,
    ord.Return_Number,
    Orr.Entry_Date as [Date],
    'SERVICE',
    ord.qty * (-1),
    ord.Final_Price * (-1),
    ord.total_Cost * (-1),
    '0',
    '',
    C.Mobile`;

            if (withImagesFlag) {
                sql += `,
    CAST(0x424d42000000000000003e0000002800000001000000010000000100010000000000040000000000000000000000000000000000000000000000ffffff008000000000 as varbinary(max)) as [Image]`;
            }

            sql += `

FROM 
        Order_Main O,
    Order_Details OD,
        ORder_return_details ord,
            Clients C,
                Order_Return Orr
WHERE
ord.delete_Flag = '0' 
        AND orr.return_number = ord.return_number 
        AND C.ID = O.C_ID 
        AND ord.OD_ID = od.ID 
        AND ord.Delete_Flag = '0' 
        AND OD.Entry_Date = O.O_Date 
        AND O.O_ID = OD.O_ID 
        AND od.Inventory_Type = 'SERVICE'
        AND Orr.Entry_Date BETWEEN '${fromDate}' AND '${toDate}' 
        AND od.delete_Flag = '0'`;

            if (barcode) {
                sql += ` 
    AND od.barcode = '${barcode}'`;
            }

            if (T_Invoice_Number) {
                sql += ` 
        AND o.I_ID = '${T_Invoice_Number}'`;
            }

            if (CT_ID) {
                sql += ` 
    AND od.CT_ID = '${CT_ID}'`;
            }

            if (S_ID) {
                sql += ` 
    AND od.S_ID = '${S_ID}'`;
            }

            if (description) {
                sql += ` 
    AND od.description LIKE '%${description}%'`;
            }

            if (Warehouse) {
                sql += ` 
    AND od.Warehouse = '${Warehouse}'`;
            }

            sql += `

    UNION ALL

SELECT
Od.Barcode,
    C.Name,
    o.I_ID as [Inv/ Ret#],
O.O_Date as [Date],
    I.Category,
    od.Qty,
    od.Final_Price,
    od.cost_price,
    '0',
    '',
    C.Mobile`;

            if (withImagesFlag) {
                sql += `,
    CAST(0x424d42000000000000003e0000002800000001000000010000000100010000000000040000000000000000000000000000000000000000000000ffffff008000000000 as varbinary(max)) as [Image]`;
            }

            sql += `

FROM 
        Order_Main O,
    Order_Details OD,
        Clients C,
            Stones_Inventory I
WHERE
I.ID = od.Stock_ID 
        AND C.ID = O.C_ID 
        AND OD.Entry_Date = O.O_Date 
        AND O.O_ID = OD.O_ID 
        AND od.Inventory_Type = 'Stones'
        AND Od.Entry_Date BETWEEN '${fromDate}' AND '${toDate}'  
        AND od.delete_Flag = '0'`;

            if (barcode) {
                sql += ` 
        AND od.barcode = '${barcode}'`;
            }

            if (T_Invoice_Number) {
                sql += ` 
            AND o.I_ID = '${T_Invoice_Number}'`;
            }

            if (CT_ID) {
                sql += ` 
        AND od.CT_ID = '${CT_ID}'`;
            }

            if (S_ID) {
                sql += ` 
        AND od.S_ID = '${S_ID}'`;
            }

            if (description) {
                sql += ` 
        AND od.description LIKE '%${description}%'`;
            }

            if (Warehouse) {
                sql += ` 
        AND od.Warehouse = '${Warehouse}'`;
            }

            // Continue building the SQL statement for other cases...

            const result = await executeQuery(sql, db);

            const inputObject = result[0];

            for (const key in inputObject) {
                if (inputObject.hasOwnProperty(key)) {
                    if (inputObject[key].hasOwnProperty("Date")) {
                        inputObject[key].Date = moment.utc(inputObject[key].Date).format("DD-MMM-yyyy, HH:mm:ss");
                    }
                    flatArray.push(inputObject[key]);
                }
            }
        }

        res.status(200).json({records: flatArray});
    } catch (error) {
        console.log("asjkdjkaskd", error);

        res.status(500).json({error_message: error.message});
    }
};

// Helper function to execute a single query
const executeQuery = (query, db) => {
    return new Promise((resolve, reject) => {
        console.log("Promise");
        // console.log(db);
        db.query(query)
            .then((result) => {
                // console.log(result);
                resolve(result);
            })
            .catch((error) => {
                console.log("Error", error);
                reject(error);
            });
    });
};

module.exports = {
    getSalesReport, getSalesReport2, getSalesPerClient, getSalesByCategory, getSalesPerSource, getSalesPerSupplier,
};
