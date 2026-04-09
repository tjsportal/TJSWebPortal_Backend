const { getDbObject } = require("../../helper/dbConnector");
const { Frm_Main } = require("../helper/Constants");
const moment = require("moment");

const getClientInfo = async (req, res) => {

    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);


        const {
            searchText
        } = req.body;




        // console.log(systemConfiguration);
        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);


        let query = `SELECT ID, Name, Account_Balance, Mobile, Ring_Size, Email, Address, Remarks, Active_Date, Account_Balance_Gold, Warehouse, Last_Transaction_Date, Country,  Instagram, Town, State, PostCode
                FROM Clients Where Delete_Flag='0'`

        if (searchText) {

            query += `And ( Name like '%${searchText}%' OR Mobile like '%${searchText}%' )`
        }



        const result = await db.query(query);
        const inputObject = result[0];
        const flatArray = [];

        for (const key in inputObject) {
            if (inputObject.hasOwnProperty(key)) {
                if (inputObject[key].hasOwnProperty('Last_Transaction_Date')) {
                    inputObject[key].Last_Transaction_Date = moment.utc(inputObject[key].Last_Transaction_Date).format('DD-MMM-yyyy, HH:mm:ss');
                }
                flatArray.push(inputObject[key]);
            }
        }

        res.status(200).json({ records: flatArray });



    } catch (error) {
        console.log("error", error)

        res.status(500).json({ error: error });
    }

};



const getClientStatement = async (req, res) => {

    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);


        const {
            fromDate,
            toDate,
            excludeHiddenTransactionFlag,
            C_ID
        } = req.body;


        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);


        let sql = ` select  Entry_date as [Date] ,Reference,R_ID as [REF#],DEBIT,CREDIT,BALANCE_BEFORE,BALANCE_AFTER,Remarks,
        Warehouse,Hide,ID  from CLIENT_STATEMENT where 
c_id ='${C_ID}'and Entry_DATE between '${fromDate}' and '${toDate}'  `


        if (excludeHiddenTransactionFlag) {
            sql += ` and (Hide <> '1' Or Hide is null) `
        }

        sql += `ORDER BY ID ASC `




        const result = await db.query(sql);
        const inputObject = result[0];
        const flatArray = [];

        for (const key in inputObject) {
            if (inputObject.hasOwnProperty(key)) {
                if (inputObject[key].hasOwnProperty('Date')) {
                    inputObject[key].Date = moment.utc(inputObject[key].Date).format('DD-MMM-yyyy, HH:mm:ss');
                }
                flatArray.push(inputObject[key]);
            }
        }

        res.status(200).json({ records: flatArray });



    } catch (error) {
        console.log("error", error)

        res.status(500).json({ error: error });
    }

};




const getClientSaleDetail = async (req, res) => {

    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);



        const {
            fromDate,
            toDate,
            excludeHiddenTransactionFlag,
            C_ID
        } = req.body;


        // console.log(systemConfiguration);
        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);



        let sql = `select  Od.Barcode,C.Name,o.I_ID as [Inv/Ret#],O.O_Date as [Date],o.O_ID as [Order#],I.Category,I.Description,Price,
od.Qty,od.qty_R, od.Total_Price, od.Item_Discount, od.Final_Price, ((Price  * qty_R) - (Price*Qty_R)*0.01*(item_discount)) As [Final Price After Return],Appraisal_Price,
case od.Stock_Type when '9K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_9K_Value}/995) when '18K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_18K_Value}/995) when '14K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_14K_Value}/995) when '21K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_21K_Value}/995) when '22K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_22K_Value}/995) when '24K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_24K_Value}/995) Else '0' End as [Weight995],
case when od.item_type ='Piece' then (od.Cost_price*od.qty) else od.cost_price END as [Cost] ,
Weight_Diamond_A,Weight_OS,Stock_Type,od.Inventory_Type,od.Invoice_Text,od.Weight_Silver,od.Weight_Platinum,
 case od.Stock_Type when '9K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_9K_Value} /750) when '18K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_18K_Value}/750) when '14K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_14K_Value}/995) when '21K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_21K_Value}/750) when '22K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_22K_Value}/750) when '24K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_24K_Value}/750) Else '0' End as [Weight 18K],
o.Counter,o.Employee,I.Collection,od.Vat_Percentage,od.Vat_Amount,I.Model,I.Image_DB,External_Ref_Number as [External Ref#]
from Order_Main O, Order_Details OD,Clients C, Inventory I where  I.ID= od.Stock_ID and C.ID=O.C_ID 
and  OD.Entry_Date=O.O_Date and O.O_ID = OD.O_ID and od.Inventory_Type <>'Stones'
and Od.Entry_Date between '${fromDate}' and '${toDate}'  
and od.delete_Flag='0' and C.ID='${C_ID}' `



        // ADDING THE SERVICES SALES

        sql += ` Union All select  Od.Barcode,C.Name,o.I_ID as [Inv/Ret#],O.O_Date as [Date],o.O_ID as [Order#],
'SERVICE' as [Category] ,Od.Description,Price,
od.Qty,od.qty_R, od.Total_Price, od.Item_Discount, od.Final_Price,
((Price  * qty_R) - (Price*Qty_R)*0.01*(item_discount)) As [Final Price After Return],Appraisal_Price,
'0' as [Weight995],
od.Cost_price*od.qty as [Cost] ,
Weight_Diamond_A,Weight_OS,Stock_Type,od.Inventory_Type,od.Invoice_Text,od.Weight_Silver,od.Weight_Platinum,
'0' as [Weight 18K],
o.Counter,o.Employee,'' as [Collection],od.Vat_Percentage,od.Vat_Amount,'' as [Model],
CAST(0x424d42000000000000003e0000002800000001000000010000000100010000000000040000000000000000000000000000000000000000000000ffffff008000000000 as varbinary(max)) as [Image],''
from Order_Main O, Order_Details OD,Clients C where   C.ID=O.C_ID 
and  OD.Entry_Date=O.O_Date and O.O_ID = OD.O_ID and od.Inventory_Type = 'Service'
and Od.Entry_Date between '${fromDate}' and '${toDate}'  
and od.delete_Flag='0'  and C.ID='${C_ID}' `


        // SERVICES SALES
        sql += ` UNION ALL select  Od.Barcode,C.Name,ord.Return_Number,Orr.Entry_Date as [Date],
o.O_ID as [Order#],'SERVICE' as [Category],
'Returned- '+ od.Description,ord.Price*(-1) , ord.qty*(-1),ord.qty*(-1), ord.Price*(-1)* ord.qty, 
ord.Item_Discount,
ord.Final_Price*(-1),ord.Final_Price*(-1),Appraisal_Price, '0' as [Weight995] ,
ord.total_Cost*(-1),Weight_Diamond_A,Weight_OS,od.Stock_Type,od.Inventory_Type,od.Invoice_Text,
od.Weight_Silver,od.Weight_Platinum,
'0' as [Weight18k] ,
o.Counter,o.Employee  ,'' ,ord.Vat_Percentage,ord.Vat_Amount  *(-1),'',
CAST(0x424d42000000000000003e0000002800000001000000010000000100010000000000040000000000000000000000000000000000000000000000ffffff008000000000 as varbinary(max)) as [Image],''
from Order_Main O, Order_Details OD,ORder_return_details ord,Clients C, Order_Return Orr  where   
ord.delete_Flag='0' and  orr.return_number =ord.return_number and C.ID=O.C_ID and ord.OD_ID=od.ID and orr.Invoice_number=O.I_ID   and ord.Entry_Date=orr.Entry_Date 
and ord.Delete_Flag='0' and  OD.Entry_Date=O.O_Date and O.O_ID = OD.O_ID  and od.Inventory_Type = 'Service'
and Orr.Entry_Date between '${fromDate}' and '${toDate}'
and od.delete_Flag='0'  and C.ID='${C_ID}' `




        sql += ` UNION ALL select  Od.Barcode,C.Name,ord.Return_Number,Orr.Entry_Date as [Date],o.O_ID as [Order#],I.Category,
'Returned- '+ od.Description,ord.Price*(-1) , ord.qty*(-1),ord.qty*(-1), ord.Price*(-1)* ord.qty, ord.Item_Discount,
ord.Final_Price*(-1),ord.Final_Price*(-1),Appraisal_Price, (case od.Stock_Type 
     when '9K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_9K_Value}/995) when '18K' then (od.Weight_Gold * ${Frm_Main.Stock_Type_18K_Value}/995) when '14K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_14K_Value}/995) when '21K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_21K_Value}/995) when '22K' then (od.Weight_Gold*${Frm_Main.Stock_Type_22K_Value}/995) when '24K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_24K_Value}/995) Else '0' End ) *(-1) as [Weight995] ,
ord.total_Cost*(-1),Weight_Diamond_A,Weight_OS,od.Stock_Type,od.Inventory_Type,od.Invoice_Text,
 od.Weight_Silver,od.Weight_Platinum,
  (case od.Stock_Type 
     when '9K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_9K_Value} /750) when '18K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_18K_Value}/750) when '14K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_14K_Value}/750) when '21K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_21K_Value}/750) when '22K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_22K_Value}/750) when '24K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_24K_Value}/750) Else '0' End ) *(-1) as [Weight18k] ,
 o.Counter,o.Employee  ,I.Collection ,ord.Vat_Percentage,ord.Vat_Amount  *(-1),I.Model,I.Image_DB,External_Ref_Number as [External Ref#]
from Order_Main O, Order_Details OD,ORder_return_details ord,Clients C, Order_Return Orr , Inventory I where  I.ID= od.Stock_ID 
and ord.delete_Flag='0' and  orr.return_number =ord.return_number and C.ID=O.C_ID and ord.OD_ID=od.ID 
and ord.Delete_Flag='0' and  OD.Entry_Date=O.O_Date and O.O_ID = OD.O_ID  and od.Inventory_Type <>'Stones' and orr.Invoice_number=O.I_ID   and ord.Entry_Date=orr.Entry_Date 
and Orr.Entry_Date between '${fromDate}' and '${toDate}'
and od.delete_Flag='0'  and C.ID='${C_ID}' `



        // Now Retrieve the Gems Sales
        sql += ` union all select  Od.Barcode,C.Name,o.I_ID as [Inv/Ret#],O.O_Date as [Date],o.O_ID as [Order#],I.Category,I.Description,Price,
od.Qty,od.qty_R, od.Total_Price, od.Item_Discount, od.Final_Price,
((Price  * qty_R) - (Price*Qty_R)*0.01*(item_discount)) As [Final Price After Return],Appraisal_Price,
0,
od.cost_price ,
Weight_Diamond_A,Weight_OS,Stock_Type,od.Inventory_Type,od.Invoice_Text,od.Weight_Silver,od.Weight_Platinum,'0',
        o.Counter,o.Employee,'',od.Vat_Percentage,od.Vat_Amount,'',I.Image_DB,''
from Order_Main O, Order_Details OD,Clients C, Stones_Inventory I
  where  I.ID= od.Stock_ID and C.ID=O.C_ID 
and  OD.Entry_Date=O.O_Date and O.O_ID = OD.O_ID and od.Inventory_Type = 'Stones'
and Od.Entry_Date between '${fromDate}' and '${toDate}'  
and od.delete_Flag='0'  and C.ID='${C_ID}'`



        sql += ` UNION ALL select  Od.Barcode,C.Name,ord.Return_Number,Orr.Entry_Date as [Date],o.O_ID as [Order#],I.Category,
'Returned- '+ od.Description,ord.Price*(-1) , ord.qty*(-1),ord.qty*(-1), ord.Price*(-1)* ord.qty, ord.Item_Discount,
ord.Final_Price*(-1),ord.Final_Price*(-1), Appraisal_Price,
  0 ,
ord.total_Cost*(-1),Weight_Diamond_A,Weight_OS,od.Stock_Type,od.Inventory_Type,od.Invoice_Text,od.Weight_Silver,
 od.Weight_Platinum,'0',o.Counter,o.Employee  ,''  ,ord.Vat_Percentage,ord.Vat_Amount  *(-1),'',I.Image_DB,''
from Order_Main O, Order_Details OD,ORder_return_details ord,Clients C, Order_Return Orr , Stones_Inventory I where  I.ID= od.Stock_ID 
and ord.delete_Flag='0' and  orr.return_number =ord.return_number and C.ID=O.C_ID and ord.OD_ID=od.ID 
and ord.Delete_Flag='0' and  OD.Entry_Date=O.O_Date and O.O_ID = OD.O_ID  and od.Inventory_Type ='Stones' and orr.Invoice_number=O.I_ID   and ord.Entry_Date=orr.Entry_Date 
and Orr.Entry_Date between '${fromDate}' and '${toDate}'
and od.delete_Flag='0'   and C.ID='${C_ID}' `






        const result = await db.query(sql);
        const inputObject = result[0];
        const flatArray = [];

        for (const key in inputObject) {
            if (inputObject.hasOwnProperty(key)) {
                if (inputObject[key].hasOwnProperty('Date')) {
                    inputObject[key].Date = moment.utc(inputObject[key].Date).format('DD-MMM-yyyy, HH:mm:ss');
                }
                flatArray.push(inputObject[key]);
            }
        }

        res.status(200).json({ records: flatArray });



    } catch (error) {
        console.log("error", error)

        res.status(500).json({ error: error });
    }

};



const getClientSaleSummary = async (req, res) => {

    try {

        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);


        const {
            fromDate,
            toDate,
            C_ID,
            excludeHiddenTransactionFlag,
        } = req.body;


        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);



        let sql = ` select  'Sales'  as [Transaction_Type],Sum(od.Qty) as [Total QTY],Sum(od.Final_Price) as [Total Amount],
        Sum(case od.Stock_Type when '18K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_18K_Value}/995) when '14K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_14K_Value}/995) when '21K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_21K_Value}/995) when '22K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_22K_Value}/995) when '24K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_24K_Value}/995) Else '0' End ) as [Weight995]  
                    from Order_Main O, Order_Details OD,Clients C , Inventory I, Suppliers S
                    where I.S_ID=S.ID and I.ID= od.Stock_ID and   C.ID=O.C_ID and  OD.Entry_Date=O.O_Date and O.O_ID = OD.O_ID  
                    and OD.Inventory_Type<> 'Stones'
                    and Od.Entry_Date between '${fromDate}' and '${toDate}'
                    and od.delete_Flag='0' and C.ID='${C_ID}' `



        sql += `  UNION ALL Select  'Sales Return' as [Transaction_Type],sum(ord.Qty), Sum(ord.Final_Price)*(-1),
        Sum (Case od.Stock_Type When '18K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_18K_Value}/995) when '14K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_14K_Value}/995) when '21K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_21K_Value}/995) when '22K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_22K_Value}/995) when '24K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_24K_Value}/995) Else '0' End ) *(-1)   
        from Order_Main O, Order_Details OD,ORder_return_details ord,Clients C, Order_Return Orr , Inventory I , Suppliers S
    where I.S_ID=S.ID and  I.ID= od.Stock_ID and ord.delete_Flag='0' and  orr.return_number =ord.return_number and C.ID=O.C_ID
    and ord.OD_ID=od.ID and ord.Delete_Flag='0' and  OD.Entry_Date=O.O_Date and O.O_ID = OD.O_ID    and OD.Inventory_Type<> 'Stones'
    and Orr.Entry_Date between '${fromDate}' and '${toDate}' and od.delete_Flag='0'  
and orr.Invoice_number=O.I_ID  and ord.Entry_Date=orr.Entry_Date  and  OD.Entry_Date=O.O_Date and C.ID='${C_ID}'`


        sql += ` Union All select  'Gems' as [Transaction_Type],Sum(od.Qty) as [Total],Sum(od.Final_Price) as [Total Sales],
Sum(case od.Stock_Type when '18K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_18K_Value}/995) when '14K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_14K_Value}/995) when '21K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_21K_Value}/995) when '22K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_22K_Value}/995) when '24K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_24K_Value}/995) Else '0' End ) as [Weight995]  
            from Order_Main O, Order_Details OD,Clients C , Stones_Inventory I, Suppliers S
            where I.S_ID=S.ID and I.ID= od.Stock_ID and   C.ID=O.C_ID and  OD.Entry_Date=O.O_Date and O.O_ID = OD.O_ID  
            and OD.Inventory_Type= 'Stones'
            and Od.Entry_Date between '${fromDate}' and '${toDate}'
            and od.delete_Flag='0' and C.ID='${C_ID}'  `


        sql += `  UNION ALL Select  'Gems Return' as [Transaction_Type],sum(ord.Qty), Sum(ord.Final_Price)*(-1),
        Sum (Case od.Stock_Type When '18K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_18K_Value}/995) when '14K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_14K_Value}/995) when '21K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_21K_Value}/995) when '22K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_22K_Value}/995) when '24K' then (od.Weight_Gold* ${Frm_Main.Stock_Type_24K_Value}/995) Else '0' End ) *(-1)   
        from Order_Main O, Order_Details OD,ORder_return_details ord,Clients C, Order_Return Orr , Stones_Inventory I , Suppliers S
    where I.S_ID=S.ID and  I.ID= od.Stock_ID and ord.delete_Flag='0' and  orr.return_number =ord.return_number and C.ID=O.C_ID
    and ord.OD_ID=od.ID and ord.Delete_Flag='0' and  OD.Entry_Date=O.O_Date and O.O_ID = OD.O_ID    and OD.Inventory_Type= 'Stones'
    and Orr.Entry_Date between '${fromDate}' and '${toDate}' and od.delete_Flag='0'  
and orr.Invoice_number=O.I_ID  and ord.Entry_Date=orr.Entry_Date  and  OD.Entry_Date=O.O_Date  and C.ID='${C_ID}' `





        sql += `Union All select  'Service' as [Transaction_Type],Sum(od.Qty) as [Total],Sum(od.Final_Price) as [Total Sales],
'0' as [Weight995]  
            from Order_Main O, Order_Details OD,Clients C 
            where  C.ID=O.C_ID and  OD.Entry_Date=O.O_Date and O.O_ID = OD.O_ID  
            and OD.Inventory_Type = 'SERVICE'
            and Od.Entry_Date between '${fromDate}' and '${toDate}'
            and od.delete_Flag='0'  
           and C.ID='${C_ID}'`


        sql += `  UNION ALL Select 'Service Return' as [Transaction_Type], sum(ord.Qty), Sum(ord.Final_Price)*(-1),
'0' from Order_Main O, Order_Details OD,ORder_return_details ord,Clients C, Order_Return Orr
where  ord.delete_Flag='0' and  orr.return_number =ord.return_number and C.ID=O.C_ID
and ord.OD_ID=od.ID and ord.Delete_Flag='0' and  OD.Entry_Date=O.O_Date and O.O_ID = OD.O_ID    and OD.Inventory_Type= 'SERVICE'
and Orr.Entry_Date between '${fromDate}' and '${toDate}' and od.delete_Flag='0'  
and C.ID='${C_ID}'
and orr.Invoice_number=O.I_ID  and ord.Entry_Date=orr.Entry_Date  and  OD.Entry_Date=O.O_Date `





        const result = await db.query(sql);
        const inputObject = result[0];
        const flatArray = [];

        for (const key in inputObject) {
            if (inputObject.hasOwnProperty(key)) {
                flatArray.push(inputObject[key]);
            }
        }

        res.status(200).json({ records: flatArray });



    } catch (error) {
        console.log("error", error)

        res.status(500).json({ error: error });
    }

};



module.exports = {
    getClientInfo,
    getClientStatement,
    getClientSaleDetail,
    getClientSaleSummary
}