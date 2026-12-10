export const SAMPLE_LOG = `__CONTENT__:   "checkVoucherRs": {"voucherInfo":[{"msisdn":"6281914570172","subscriberNo":"1749564288","voucherTypeCode":"AX-RM77792374DPO-TSP","voucherPrice":"20000","voucherDescription":"SP AXIS 3GB di Kota-mu 30hr","effectiveDate":"30-Oct-2025","expirationDate":"16-Jan-2027","voucherBalance":"1"},{"msisdn":"6281914570172","subscriberNo":"1749564288","voucherTypeCode":"AX-RM77792374DPO-TSP","voucherPrice":"20000","voucherDescription":"SP AXIS 3GB di Kota-mu 30hr","effectiveDate":"17-Feb-2026","expirationDate":"17-Feb-2027","voucherBalance":"1"},{"msisdn":"6281914570172","subscriberNo":"1749564288","voucherTypeCode":"XL-WG2SPFLMX10G28DMR2RB","voucherPrice":"34500","voucherDescription":"SP 10K FlexMax 10GB, 28hr (SP10K-D)","effectiveDate":"22-Nov-2026","expirationDate":"22-Nov-2027","voucherBalance":"1"},{"msisdn":"6281914570172","subscriberNo":"1749564288","voucherTypeCode":"XL-WGSPFLMX7G28DMR2RO","voucherPrice":"27000","voucherDescription":"SP 10K FlexMax 7GB, 28hr","effectiveDate":"22-Nov-2026","expirationDate":"28-Nov-2027","voucherBalance":"1"},{"msisdn":"6281914570172","subscriberNo":"1749564288","voucherTypeCode":"AX-WG77844004BR-V","voucherPrice":"18000","voucherDescription":"AIGO Mini 10GB 5hr","effectiveDate":"02-Dec-2026","expirationDate":"01-Dec-2027","voucherBalance":"1"},{"msisdn":"6281914570172","subscriberNo":"1749564288","voucherTypeCode":"XL-WGFNHA77842994RO","voucherPrice":"8500","voucherDescription":"FlexMini 10GB, 1hr - 10000 (Voucher)","effectiveDate":"08-Dec-2026","expirationDate":"07-Dec-2027","voucherBalance":"1"},{"msisdn":"6281914570172","subscriberNo":"1749564288","voucherTypeCode":"AX-WGN77844044BR-V","voucherPrice":"11000","voucherDescription":"AIGO Mini 7GB 2hr","effectiveDate":"10-Dec-2026","expirationDate":"09-Dec-2027","voucherBalance":"0"},{"msisdn":"6281914570172","subscriberNo":"1749564288","voucherTypeCode":"AX-RM77843684RSHT9-V","voucherPrice":"72500","voucherDescription":"AIGO Bronet 30GB 28hr","effectiveDate":"10-Dec-2026","expirationDate":"16-Dec-2027","voucherBalance":"0"}]}Hide`

export const SAMPLE_DUMP = `1
12-10 12:18:56.012
__CONTENT__:2026-12-10T12:18:55.702+07:00  INFO 1 --- [xwg-backend-trx-tembak] [nio-8080-exec-9] c.x.g.b.s.impl.TembakPaketServiceImpl    : Call injectPaketDompul::com.xl.grosir.be.entity.User@22f48eb8

2
12-10 12:18:56.012
__CONTENT__:2026-12-10T12:18:55.702+07:00  INFO 1 --- [xwg-backend-trx-tembak] [nio-8080-exec-9] c.x.grosir.be.dao.impl.AppConfigDaoImpl  : Load BE Configuration

3
12-10 12:18:56.012
__CONTENT__:2026-12-10T12:18:55.712+07:00  INFO 1 --- [xwg-backend-trx-tembak] [nio-8080-exec-9] c.x.g.b.s.impl.TembakPaketServiceImpl    : SOA-REQ::[6287787072714]:{

4
12-10 12:18:56.012
__CONTENT__:  "injectVoucherTransactionsRq" : {

5
12-10 12:18:56.012
__CONTENT__:    "headerRq" : {

6
12-10 12:18:56.012
__CONTENT__:      "requestDate" : "10-12-2026 12:18:55",

7
12-10 12:18:56.012
__CONTENT__:      "requestId" : "ISI735761261210121855704",

8
12-10 12:18:56.012
__CONTENT__:      "channel" : "AWG"

9
12-10 12:18:56.012
__CONTENT__:    },

10
12-10 12:18:56.012
__CONTENT__:    "injectVoucherTransaction" : {

11
12-10 12:18:56.012
__CONTENT__:      "insertVoucherList" : {

12
12-10 12:18:56.012
__CONTENT__:        "roMsisdn" : "6287787072714",

13
12-10 12:18:56.012
__CONTENT__:        "voucherTypeCode" : "AX-WG77843984B6PR-V",

14
12-10 12:18:56.012
__CONTENT__:        "voucherPrice" : 14100,

15
12-10 12:18:56.012
__CONTENT__:        "effectiveDate" : "09-12-2026 12:00:00",

16
12-10 12:18:56.012
__CONTENT__:        "expirationDate" : "08-12-2027 12:00:00",

17
12-10 12:18:56.012
__CONTENT__:        "aoName" : "AIGO Mini 7GB 5hr"

18
12-10 12:18:56.012
__CONTENT__:      },

19
12-10 12:18:56.012
__CONTENT__:      "injectTarget" : [ "1185170000221390|1|I1OAJCBUS062877870727141185170000221390016" ]

20
12-10 12:18:56.012
__CONTENT__:    }

21
12-10 12:18:56.012
__CONTENT__:  }

22
12-10 12:18:56.012
__CONTENT__:}

23
12-10 12:18:56.012
__CONTENT__:2026-12-10T12:18:55.747+07:00  INFO 1 --- [xwg-backend-trx-tembak] [nio-8080-exec-9] c.x.g.b.s.s.i.CommonSoaRestServiceImpl   : payloadResponse:

24
12-10 12:18:56.012
__CONTENT__:{"injectVoucherTransactionsRs":{"headerRs":{"responseCode":"00","responseMessage":"Success"},"injectVoucherTransaction":{"batchId":"718bf7f0-a538-4922-b9e7-2f532f61a5c4","status":"Success"}}}

25
12-10 12:18:56.012
__CONTENT__:2026-12-10T12:18:55.750+07:00  INFO 1 --- [xwg-backend-trx-tembak] [nio-8080-exec-9] c.x.g.b.s.impl.TembakPaketServiceImpl    : Success call SOAR and update success invoke SOAR ::[6287787072714]: ISI735761261210121855704

26
12-10 12:18:56.013
__CONTENT__:2026-12-10T12:18:55.619+07:00  INFO 1 --- [xwg-backend-trx-tembak] [nio-8080-exec-5] c.x.g.b.s.impl.TembakPaketServiceImpl    : Call injectPaketDompul::com.xl.grosir.be.entity.User@7447db27

27
12-10 12:18:56.013
__CONTENT__:2026-12-10T12:18:55.619+07:00  INFO 1 --- [xwg-backend-trx-tembak] [nio-8080-exec-5] c.x.grosir.be.dao.impl.AppConfigDaoImpl  : Load BE Configuration

28
12-10 12:18:56.013
__CONTENT__:2026-12-10T12:18:55.630+07:00  INFO 1 --- [xwg-backend-trx-tembak] [nio-8080-exec-5] c.x.g.b.s.impl.TembakPaketServiceImpl    : SOA-REQ::[6287879121947]:{

29
12-10 12:18:56.013
__CONTENT__:  "injectVoucherTransactionsRq" : {

30
12-10 12:18:56.013
__CONTENT__:    "headerRq" : {

31
12-10 12:18:56.013
__CONTENT__:      "requestDate" : "10-12-2026 12:18:55",

32
12-10 12:18:56.013
__CONTENT__:      "requestId" : "ISI615514261210121855621",

33
12-10 12:18:56.013
__CONTENT__:      "channel" : "AWG"

34
12-10 12:18:56.013
__CONTENT__:    },

35
12-10 12:18:56.013
__CONTENT__:    "injectVoucherTransaction" : {

36
12-10 12:18:56.013
__CONTENT__:      "insertVoucherList" : {

37
12-10 12:18:56.013
__CONTENT__:        "roMsisdn" : "6287879121947",

38
12-10 12:18:56.013
__CONTENT__:        "voucherTypeCode" : "AX-WG77843984B3PR-V",

39
12-10 12:18:56.013
__CONTENT__:        "voucherPrice" : 14600,

40
12-10 12:18:56.013
__CONTENT__:        "effectiveDate" : "02-12-2026 12:00:00",

41
12-10 12:18:56.013
__CONTENT__:        "expirationDate" : "01-12-2027 12:00:00",

42
12-10 12:18:56.013
__CONTENT__:        "aoName" : "AIGO Mini 7GB 5hr"

43
12-10 12:18:56.013
__CONTENT__:      },

44
12-10 12:18:56.013
__CONTENT__:      "injectTarget" : [ "1185170000221387|1|IV8NH2BJS062878791219471185170000221387016" ]

45
12-10 12:18:56.013
__CONTENT__:    }

46
12-10 12:18:56.013
__CONTENT__:  }

47
12-10 12:18:56.013
__CONTENT__:}

48
12-10 12:18:56.013
__CONTENT__:2026-12-10T12:18:55.665+07:00  INFO 1 --- [xwg-backend-trx-tembak] [nio-8080-exec-5] c.x.g.b.s.impl.TembakPaketServiceImpl    : Success call SOAR and update success invoke SOAR ::[6287879121947]: ISI615514261210121855621`
