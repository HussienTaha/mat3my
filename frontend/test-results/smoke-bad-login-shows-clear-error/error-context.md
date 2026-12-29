# Page snapshot

```yaml
- main [ref=e3]:
  - generic [ref=e4]:
    - generic [ref=e5]:
      - img "لوجو المطعم" [ref=e7]
      - heading "مطعمي" [level=1] [ref=e8]
      - paragraph [ref=e9]: دخول الموظفين
    - generic [ref=e10]:
      - generic [ref=e11]:
        - button "كلمة المرور" [ref=e12] [cursor=pointer]
        - button "PIN سريع" [ref=e13] [cursor=pointer]
      - generic [ref=e14]:
        - generic [ref=e15]:
          - generic [ref=e16]: اسم المستخدم
          - textbox "اسم المستخدم" [ref=e17]: admin
        - generic [ref=e18]:
          - generic [ref=e19]: كلمة المرور
          - textbox "كلمة المرور" [ref=e20]: wrong-password-123
        - alert [ref=e21]: Invalid username or password
        - button "دخول" [ref=e22] [cursor=pointer]:
          - img [ref=e23]
          - text: دخول
```