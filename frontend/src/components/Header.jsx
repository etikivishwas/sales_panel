export default function Header() {
  return (
    <>
      <style>{`
        .top{
          display:flex;
          align-items:center;
          padding:12px 16px;
          background:#ffffff;
          min-height:68px;
        }

        .header-logo{
          height:42px;
          width:auto;
          max-width:180px;
          object-fit:contain;
          display:block;
        }

        @media (max-width: 480px){
          .header-logo{
            height:38px;
            max-width:160px;
          }
        }
      `}</style>

      <header className="top">
        <img
          src="/LOGO.svg"
          alt="TEDOBIZ"
          className="header-logo"
        />
      </header>
    </>
  );
}