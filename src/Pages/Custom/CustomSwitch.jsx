import { FormControl, FormControlLabel, Switch } from '@mui/material';

const CustomSwitch = ({ id, checked, onChange, disabled = false }) => {
    return (
        <div dir="ltr" style={{ display: 'inline-flex', verticalAlign: 'middle', direction: 'ltr' }}>
            <FormControl dir="ltr" sx={{ direction: 'ltr', m: 0 }}>
                <FormControlLabel
                    control={
                        <Switch
                            id={id}
                            checked={checked}
                            onChange={onChange}
                            disabled={disabled}
                            inputProps={{ 'aria-label': 'controlled' }}
                            sx={{
                                direction: 'ltr',
                                '& .MuiSwitch-switchBase': {
                                    left: 0,
                                    right: 'auto',
                                },
                                '& .MuiSwitch-switchBase.Mui-checked': {
                                    color: 'var(--primary-color)',
                                    transform: 'translateX(20px)',
                                    left: 0,
                                    right: 'auto',
                                },
                                '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                                    backgroundColor: 'var(--primary-color)',
                                },
                            }}
                        />
                    }
                    label=""
                    sx={{ margin: 0, direction: 'ltr' }}
                />
            </FormControl>
        </div>
    );
};

export default CustomSwitch;
