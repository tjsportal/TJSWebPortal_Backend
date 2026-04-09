// Functions will be here.
const {getDbObject} = require("../../helper/dbConnector");
const moment = require("moment/moment");

const getCatalogReport = async (req, res) => {

    try {
        const base64String = req.header('Information');
        const decodedString = Buffer.from(base64String, 'base64').toString('utf-8');
        const dbConfig = JSON.parse(decodedString);

        // Parse the fromDate and toDate parameters from the request body
        const {
            warehouse,
            Collection,
            Barcode,
            Inventory_Type,
            allDates,
            fromDate,
            toDate,
            CT_ID,
            S_ID,
            quantity,
            quantityLessThan,
            T_PRICE_MAX,
            T_PRICE_MIN,
            CB_Labor_Selling,
            Description,
            currency,
            Currency_Control,
            exchangeRates
        } = req.body;
        console.log(Currency_Control);
        const db = await getDbObject(dbConfig.db_host,dbConfig.db_catalog,dbConfig.db_instance, dbConfig.db_user, dbConfig.db_password);

        let query = `select  `;
        if (Inventory_Type === "diamond") {
            query += `Image_DB,Barcode, Category, Description,
        Qty,
       T_Total_Selling   as [Total Selling],G_Weight_Gold,MD_Carat as 
       [Carat],(Select Specs = STUFF(
        (Select char(10) + temp.Specs from(Select    Case When Temp1.Stones = 0 Then '' 
        Else Cast(Temp1.Stones as varchar(10)) End + ' ' + Temp1.Stone_Type  + Case  Temp1.Cut 
        when '' then '' else ', '+ Temp1.Cut  + ' cut,' end + Temp1.Dimensions+ ' '+ Case  
        Approximate_Weight when '1' then 'Total Approximate Weight ' else 'Total Known Weight ' end 
        + CAST(Temp1.Carat as varchar(10)) + 'ct' + Case  Temp1.Color when '' then '' when ' ' 
        then '' else ',Colour ' +Temp1.Color  end + Case  Temp1.Clarity when '' then '' when ' ' 
        then '' else ', Claritiy ' +Temp1.Clarity  end+ ' ' +  Temp1.Certificate_Number as [Specs] 
        From(Select SUM(CASE WHEN isnumeric(ISD.Carat) <> 0 THEN CAST(ISD.Carat AS float) ELSE 0 END)
        as [Carat],SUM(CASE WHEN isnumeric(ISD.Stones) <> 0 THEN CAST(ISD.Stones AS float) ELSE 0 END)
        as [Stones],isd.Stone_Type, isd.Cut,isd.Dimensions,Approximate_Weight, isd.Color 
        ,isd.Clarity,isd.Certificate_Number From Inventory_Stone_Details ISD Where 
        ISD.Inv_ST_MID = I.Inv_ST_MID  and    I.Inv_ST_MID <>'0' and  I.Inv_ST_MID is not null  
        Group by isd.Stone_Type, isd.Cut,isd.Dimensions,Approximate_Weight, isd.Color ,
        isd.Clarity,isd.Certificate_Number)temp1) tempFOR XML PATH ('')), 1, 1, '') )
        as [Specs]  From Inventory I Where delete_flag='0'  and  
        Inventory_Type in ('Diamond PO','Gold PO') and Show_Catalog='1'  `
        } else {
            query += `Image_DB,Barcode, Category, Description,Qty,
        T_Total_Selling  as [Total Selling],G_Weight_Gold,MD_Carat as 
        [Carat],(Select Specs = STUFF((Select char(10) + temp.Specs from 
        ( Select isnull(I1.Prefix1,'')  + ' ' + CAST(I1.MD_Carat as varchar(10)) + 
        '(CT) ' +isnull(I1.MD_Specs,'') + ' ' + CAST(I1.MD_Stones_Qty as varchar(10)) + 
        '(st)' as [Specs] From Inventory I1 Where I1.ID = I.ID and I1.MD_Carat is not null and I1.MD_Carat <> '0'
       union all Select  isnull(I2.Prefix2,'') + '' + CAST(I2.OD_Carat as varchar(10)) + '(CT) ' +isnull(I2.OD_Specs,'') + ' ' + CAST(I2.OD_Stones_Qty as varchar(10)) + '(st)' From Inventory I2 Where i2.ID = I.ID and I2.OD_Carat is not null and I2.OD_Carat <>'0'
          union all Select  isnull(I3.Prefix3,'') + '' + CAST(I3.CS_Carat as varchar(10)) + '(CT) ' +isnull(I3.CS_Specs,'') + ' ' + CAST(I3.CS_Stones_Qty as varchar(10)) + '(st)' From Inventory I3 Where I3.ID = I.ID  and I3.CS_Carat is not null and I3.CS_Carat <>'0'
        union all Select   CAST(isd.Stones as varchar(10)) + ' ' + isd.Stone_Type  + 
        Case  isd.Cut when '' then '' else ', '+ isd.Cut  + ' cut,' end + isd.Dimensions+ ' '+ 
        Case  Approximate_Weight when '1' then 'Total Approximate Weight ' else 'Total Known Weight ' end  + CAST(isd.Carat as varchar(10)) + 'ct' +
        Case  isd.Color when '' then '' when ' ' then '' else ', Colour ' +isd.Color  end + Case  isd.Clarity when '' then '' when ' ' then '' else ',
        Claritiy ' +isd.Clarity  end+ ' ' +  isd.Certificate_Number 
        From Inventory_Stone_Details ISD Where ISD.Inv_ST_MID = I.Inv_ST_MID  and    I.Inv_ST_MID <>'0' and  I.Inv_ST_MID is not null  
        union all Select  'Size:' + I4.G_Size From Inventory I4 Where I4.ID = I.ID  and I4.G_Size <>'') temp
                FOR XML PATH ('')), 1, 1, ''
               ) )
               as [Specs] 
        From Inventory I Where delete_flag='0'  and  Inventory_Type in ('Diamond PO','Gold PO') and Show_Catalog='1'`
        }

        if (warehouse)
            query += `And warehouse='${warehouse}'`;
        if (T_PRICE_MAX && T_PRICE_MIN) {
            if (CB_Labor_Selling) {
                query += `And G_Labor_Selling_Fixed ='0' AND G_Labor_Selling_Price   BETWEEN 
            '${T_PRICE_MIN}' and '${T_PRICE_MAX}' `;
            } else {
                query += `AND T_Total_Selling   BETWEEN '${T_PRICE_MIN}' and '${T_PRICE_MAX}'`;
            }
        }

        if (CT_ID)
            query += `and CT_ID='${CT_ID}'`;
        if (Collection)
            query += ` And Collection='${Collection}'`;
        if (currency === 'secondary')
            query += `and Secondary_Currency_Flag='1'`;
        if (currency === 'primary')
            query += `and Secondary_Currency_Flag='0'`;
        if (Inventory_Type !== 'all') {
            if (Inventory_Type === 'diamond')
                query += `and Inventory_Type in ('Gold PO','Diamond PO','Production')`;
            if (Inventory_Type === 'gold')
                query += `and Inventory_Type in ('Purchase Order')`;
        }
        if (Barcode)
            query += `And Barcode='${Barcode}'`;
        if (Description)
            query += `And description like '%${Description}%'`;
        if (S_ID)
            query += `and S_ID ='${S_ID}'`;
        if (!allDates)
            query += ` and entry_date between '${fromDate}' and '${toDate}'`;
        if (quantity === "greaterThanZero")
            query += ` and qty > 0`;
        if (quantity === "lessThanNumber")
            query += `and qty <= '${quantityLessThan}'`;
      
            query += ` Union All `;
            query += `select    `;
            query += `Image_DB,Barcode, Category, Description,Qty,T_Total_Selling   as [Total Selling],G_Weight_Gold,MD_Carat,(Select Specs = STUFF(
        (SELECT char(10)  + (CAST(Carat as varchar(10))+ '(ct) ' + Color + ' ' + Cut + ' ' + Clarity 
        + ' ' + Stone_Type + ' ' + CAST(Stone_Size as varchar(10)) + ' ' + 
        CAST(Stones_Qty as varchar(10)) + '(st)' ) FROM Production_Details where PO_ID in 
        (Select Po.Ref_Number from Production_Order PO, Inventory II where II.ID=I.ID and 
        II.Delete_Flag='0' and PO.ID=II.PO_ID )and carat is not null  FOR XML PATH ('')), 1, 1, ''
        ) )
        as [Specs] 
        From Inventory I Where delete_flag='0' and Show_Catalog='1'   
        and Inventory_Type = 'Production'`;
    
            if (warehouse)
                query += `And warehouse='${warehouse}'`;
            if (Inventory_Type !== 'all') {
                if (Inventory_Type === 'diamond')
                    query += `and Inventory_Type in ('Gold PO','Diamond PO','Production')`;
                if (Inventory_Type === 'gold')
                    query += `and Inventory_Type in ('Purchase Order')`;
            }
            if (T_PRICE_MAX && T_PRICE_MIN) {
                if (CB_Labor_Selling) {
                    query += `And G_Labor_Selling_Fixed ='0' AND G_Labor_Selling_Price   BETWEEN 
                '${T_PRICE_MIN}' and '${T_PRICE_MAX}' `;
                } else {
                    query += `AND T_Total_Selling   BETWEEN '${T_PRICE_MIN}' and '${T_PRICE_MAX}'`;
                }
            }
            if (Description)
                query += `And description like '%${Description}%'`;
            if (Collection)
                query += ` And Collection='${Collection}'`;
            if (Barcode)
                query += `And Barcode='${Barcode}'`;
            if (currency === 'secondary')
                query += `and Secondary_Currency_Flag='1'`;
            if (currency === 'primary')
                query += `and Secondary_Currency_Flag='0'`;
            if (!allDates)
                query += ` and entry_date between '${fromDate}' and '${toDate}'`;
            if (quantity === "greaterThanZero")
                query += ` and qty > 0`;
            if (quantity === "lessThanNumber")
                query += `and qty <= '${quantityLessThan}'`;
            if (CT_ID)
                query += `and CT_ID='${CT_ID}'`;
            if (S_ID)
                query += `and S_ID ='${S_ID}'`;

                
        query += `Union All `;
        query += `select   `;
        query += `Image_DB,Barcode, Category, Description,Qty,case Secondary_Currency_Flag  when  '1' Then `;


        if(Currency_Control === "Multiply"){
            query += `((G_Labor_Selling_Price*${exchangeRates.LBP_Rate_Sell}*G_Weight_Gold  + 
        G_Labor_Selling_Fixed*${exchangeRates.LBP_Rate_Sell})+ (case G_Stock_Type when  '18k' 
        then G_Weight_Gold  when '9K' then G_Weight_Gold *375/750 when '14K' then 
        G_Weight_Gold *585/750  when '21K' then G_Weight_Gold *875/750 when '22K' then
         G_Weight_Gold *916/750 when '24K' then G_Weight_Gold *999.99/750 Else 0 END)* 
         (${exchangeRates.Gold_Selling_18K}) + (case G_Stock_Type when  'Silver' then 
         G_Weight_Gold  Else 0 End) * (${exchangeRates.Silver_925_Selling}) )  + 
         (((G_Labor_Selling_Price*G_Weight_Gold  + G_Labor_Selling_Fixed )+ 
         (case G_Stock_Type when  '18k' then G_Weight_Gold  when '9K' then 
         G_Weight_Gold *375/750 when '14K' then G_Weight_Gold *585/750  when '21K' then
          G_Weight_Gold *875/750 when '22K' then G_Weight_Gold *916/750 when '24K' then
           G_Weight_Gold *999.99/750 Else 0 END)* (${exchangeRates.Gold_Selling_18K}) + 
           (case G_Stock_Type when  'Silver' then G_Weight_Gold  Else 0 End) * 
           (${exchangeRates.Silver_925_Selling}) )*0.01*G_Margin_Profit) `
        }else{
            query += `((G_Labor_Selling_Price/${exchangeRates.LBP_Rate_Sell}*G_Weight_Gold  + 
        G_Labor_Selling_Fixed/${exchangeRates.LBP_Rate_Sell})+ (case G_Stock_Type when  
        '18k' then G_Weight_Gold  when '9K' then G_Weight_Gold *375/750 when '14K' then 
        G_Weight_Gold *585/750  when '21K' then G_Weight_Gold *875/750 when '22K' then 
        G_Weight_Gold *916/750 when '24K' then G_Weight_Gold *999.99/750 Else 0 END)* 
        (${exchangeRates.Gold_Selling_18K}) + (case G_Stock_Type when  'Silver' then 
        G_Weight_Gold  Else 0 End) * (${exchangeRates.Silver_925_Selling}) )  + 
        (((G_Labor_Selling_Price*G_Weight_Gold  + G_Labor_Selling_Fixed )+ 
        (case G_Stock_Type when  '18k' then G_Weight_Gold  when '9K' then 
        G_Weight_Gold *375/750 when '14K' then G_Weight_Gold *585/750  when '21K' then 
        G_Weight_Gold *875/750 when '22K' then G_Weight_Gold *916/750 when '24K' then 
        G_Weight_Gold *999.99/750 Else 0 END)* (${exchangeRates.Gold_Selling_18K}) + 
        (case G_Stock_Type when  'Silver' then G_Weight_Gold  Else 0 End) * 
        (${exchangeRates.Silver_925_Selling}) )*0.01*G_Margin_Profit) `;
        }

        query += ` Else
  ((G_Labor_Selling_Price*G_Weight_Gold  + G_Labor_Selling_Fixed )+ 
  (case G_Stock_Type when  '18k' then G_Weight_Gold  when '9K' then 
  G_Weight_Gold *375/750 when '14K' then G_Weight_Gold *585/750  when '21K' then
   G_Weight_Gold *875/750 when '22K' then G_Weight_Gold *916/750 when '24K' then 
   G_Weight_Gold *999.99/750 Else 0 END)* (${exchangeRates.Gold_Selling_18K}) + 
   (case G_Stock_Type when  'Silver' then G_Weight_Gold  Else 0 End) * 
   (${exchangeRates.Silver_925_Selling}) )  + (((G_Labor_Selling_Price*G_Weight_Gold  + 
   G_Labor_Selling_Fixed )+ (case G_Stock_Type when  '18k' then G_Weight_Gold  when '9K' 
   then G_Weight_Gold *375/750 when '14K' then G_Weight_Gold *585/750  when '21K' then 
   G_Weight_Gold *875/750 when '22K' then G_Weight_Gold *916/750 when '24K' then 
   G_Weight_Gold *999.99/750 Else 0 END)* (${exchangeRates.Gold_Selling_18K}) + 
   (case G_Stock_Type when  'Silver' then G_Weight_Gold  Else 0 End) * 
   (${exchangeRates.Silver_925_Selling}) )*0.01*G_Margin_Profit)
        End
    ,G_Weight_Gold,'0','' 
      From Inventory I Where delete_flag='0' and Show_Catalog='1'  and Inventory_Type in 
      ('Purchase Order') and G_Item_Type = 'Piece' `;

        if (warehouse)
            query += `And warehouse='${warehouse}'`;
        if (Inventory_Type !== 'all') {
            if (Inventory_Type === 'diamond')
                query += `and Inventory_Type in ('Gold PO','Diamond PO','Production')`;
            if (Inventory_Type === 'gold')
                query += `and Inventory_Type in ('Purchase Order')`;
        }
        if (T_PRICE_MAX && T_PRICE_MIN) {
            if (CB_Labor_Selling) {
                query += `And G_Labor_Selling_Fixed ='0' AND G_Labor_Selling_Price   BETWEEN 
            '${T_PRICE_MIN}' and '${T_PRICE_MAX}' `;
            } else {
                query += `AND T_Total_Selling   BETWEEN '${T_PRICE_MIN}' and '${T_PRICE_MAX}'`;
            }
        }
        if (Description)
            query += `And description like '%${Description}%'`;
        if (Collection)
            query += ` And Collection='${Collection}'`;
        if (Barcode)
            query += `And Barcode='${Barcode}'`;
        if (currency === 'secondary')
            query += `and Secondary_Currency_Flag='1'`;
        if (currency === 'primary')
            query += `and Secondary_Currency_Flag='0'`;
        if (!allDates)
            query += ` and entry_date between '${fromDate}' and '${toDate}'`;
        if (quantity === "greaterThanZero")
            query += ` and qty > 0`;
        if (quantity === "lessThanNumber")
            query += `and qty <= '${quantityLessThan}'`;
        if (CT_ID)
            query += `and CT_ID='${CT_ID}'`;
        if (S_ID)
            query += `and S_ID ='${S_ID}'`;


            
        query += `Union All `;
        query += `select   `;
        query += `Image_DB,Barcode, Category, Description,Qty,case Secondary_Currency_Flag  when  '1' Then `;


        if(Currency_Control === "Multiply"){
            query += `((G_Labor_Selling_Price*${exchangeRates.LBP_Rate_Sell}*G_Weight_Gold  + 
        G_Labor_Selling_Fixed*${exchangeRates.LBP_Rate_Sell})+ (case G_Stock_Type when  '18k' 
        then G_Weight_Gold  when '9K' then G_Weight_Gold *375/750 when '14K' then 
        G_Weight_Gold *585/750  when '21K' then G_Weight_Gold *875/750 when '22K' then
         G_Weight_Gold *916/750 when '24K' then G_Weight_Gold *999.99/750 Else 0 END)* 
         (${exchangeRates.Gold_Selling_18K}) + (case G_Stock_Type when  'Silver' then 
         G_Weight_Gold  Else 0 End) * (${exchangeRates.Silver_925_Selling}) )  + 
         (((G_Labor_Selling_Price*G_Weight_Gold  + G_Labor_Selling_Fixed )+ 
         (case G_Stock_Type when  '18k' then G_Weight_Gold  when '9K' then 
         G_Weight_Gold *375/750 when '14K' then G_Weight_Gold *585/750  when '21K' then
          G_Weight_Gold *875/750 when '22K' then G_Weight_Gold *916/750 when '24K' then
           G_Weight_Gold *999.99/750 Else 0 END)* (${exchangeRates.Gold_Selling_18K}) + 
           (case G_Stock_Type when  'Silver' then G_Weight_Gold  Else 0 End) * 
           (${exchangeRates.Silver_925_Selling}) )*0.01*G_Margin_Profit) `
        }else{
            query += `((G_Labor_Selling_Price/${exchangeRates.LBP_Rate_Sell}*G_Weight_Gold  + 
        G_Labor_Selling_Fixed/${exchangeRates.LBP_Rate_Sell})+ (case G_Stock_Type when  
        '18k' then G_Weight_Gold  when '9K' then G_Weight_Gold *375/750 when '14K' then 
        G_Weight_Gold *585/750  when '21K' then G_Weight_Gold *875/750 when '22K' then 
        G_Weight_Gold *916/750 when '24K' then G_Weight_Gold *999.99/750 Else 0 END)* 
        (${exchangeRates.Gold_Selling_18K}) + (case G_Stock_Type when  'Silver' then 
        G_Weight_Gold  Else 0 End) * (${exchangeRates.Silver_925_Selling}) )  + 
        (((G_Labor_Selling_Price*G_Weight_Gold  + G_Labor_Selling_Fixed )+ 
        (case G_Stock_Type when  '18k' then G_Weight_Gold  when '9K' then 
        G_Weight_Gold *375/750 when '14K' then G_Weight_Gold *585/750  when '21K' then 
        G_Weight_Gold *875/750 when '22K' then G_Weight_Gold *916/750 when '24K' then 
        G_Weight_Gold *999.99/750 Else 0 END)* (${exchangeRates.Gold_Selling_18K}) + 
        (case G_Stock_Type when  'Silver' then G_Weight_Gold  Else 0 End) * 
        (${exchangeRates.Silver_925_Selling}) )*0.01*G_Margin_Profit) `;
        }

        query += ` Else
  ((G_Labor_Selling_Price*G_Weight_Gold  + G_Labor_Selling_Fixed )+ 
  (case G_Stock_Type when  '18k' then G_Weight_Gold  when '9K' then 
  G_Weight_Gold *375/750 when '14K' then G_Weight_Gold *585/750  when '21K' then
   G_Weight_Gold *875/750 when '22K' then G_Weight_Gold *916/750 when '24K' then 
   G_Weight_Gold *999.99/750 Else 0 END)* (${exchangeRates.Gold_Selling_18K}) + 
   (case G_Stock_Type when  'Silver' then G_Weight_Gold  Else 0 End) * 
   (${exchangeRates.Silver_925_Selling}) )  + (((G_Labor_Selling_Price*G_Weight_Gold  + 
   G_Labor_Selling_Fixed )+ (case G_Stock_Type when  '18k' then G_Weight_Gold  when '9K' 
   then G_Weight_Gold *375/750 when '14K' then G_Weight_Gold *585/750  when '21K' then 
   G_Weight_Gold *875/750 when '22K' then G_Weight_Gold *916/750 when '24K' then 
   G_Weight_Gold *999.99/750 Else 0 END)* (${exchangeRates.Gold_Selling_18K}) + 
   (case G_Stock_Type when  'Silver' then G_Weight_Gold  Else 0 End) * 
   (${exchangeRates.Silver_925_Selling}) )*0.01*G_Margin_Profit)
        End
    ,G_Weight_Gold,'0','' 
      From Inventory I Where delete_flag='0' and Show_Catalog='1'  and Inventory_Type in 
      ('Purchase Order') and G_Item_Type = 'Piece' `;

        if (warehouse)
            query += `And warehouse='${warehouse}'`;
        if (Inventory_Type !== 'all') {
            if (Inventory_Type === 'diamond')
                query += `and Inventory_Type in ('Gold PO','Diamond PO','Production')`;
            if (Inventory_Type === 'gold')
                query += `and Inventory_Type in ('Purchase Order')`;
        }
        if (T_PRICE_MAX && T_PRICE_MIN) {
            if (CB_Labor_Selling) {
                query += `And G_Labor_Selling_Fixed ='0' AND G_Labor_Selling_Price   BETWEEN 
            '${T_PRICE_MIN}' and '${T_PRICE_MAX}' `;
            } else {
                query += `AND T_Total_Selling   BETWEEN '${T_PRICE_MIN}' and '${T_PRICE_MAX}'`;
            }
        }
        if (Description)
            query += `And description like '%${Description}%'`;
        if (Collection)
            query += ` And Collection='${Collection}'`;
        if (Barcode)
            query += `And Barcode='${Barcode}'`;
        if (currency === 'secondary')
            query += `and Secondary_Currency_Flag='1'`;
        if (currency === 'primary')
            query += `and Secondary_Currency_Flag='0'`;
        if (!allDates)
            query += ` and entry_date between '${fromDate}' and '${toDate}'`;
        if (quantity === "greaterThanZero")
            query += ` and qty > 0`;
        if (quantity === "lessThanNumber")
            query += `and qty <= '${quantityLessThan}'`;
        if (CT_ID)
            query += `and CT_ID='${CT_ID}'`;
        if (S_ID)
            query += `and S_ID ='${S_ID}'`;
        const result = await db.query(query);
        // let resultsArray = result[0];

       
        const resultsArray = result[0].map((item) => {
            
            if (item && item.hasOwnProperty('Entry_Date') && item.Entry_Date) {
                item.Entry_Date = moment(item.Entry_Date).format('DD-MMM-yyyy, HH:mm:ss');
            }
            
            if (item && item.hasOwnProperty('Image_DB') && item.Image_DB) {
                item.Image_DB = Buffer.from(item.Image_DB, 'binary').toString('base64');;
            }

            return item;
        });
        
        // const flatArray = [];
        //
        // for (const key in inputObject) {
        //     if (inputObject.hasOwnProperty(key)) {
        //         flatArray.push(inputObject[key]);
        //     }
        // }

        // res.json({records: flatArray});
        res.json({records: resultsArray});
    } catch (error) {
        console.log(error);
        res.status(500).json({error: error});
    }

};


module.exports = {
    getCatalogReport
}
